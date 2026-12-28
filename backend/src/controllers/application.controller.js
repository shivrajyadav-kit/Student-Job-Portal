
import mongoose from "mongoose";

import Application from "../models/Application.js";
import Job from "../models/Job.js";
import Provider from "../models/Provider.js";
import Assignment from "../models/Assignment.js";

export const applyForJob = async (req, res) => {
    try {
        const { jobId } = req.params;
        const { coverLetter } = req.body;

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(jobId);

        if (!job || job.status !== "PUBLISHED") {
            return res.status(404).json({
                success: false,
                message: "Job not found or not available"
            });
        }

        const provider = await Provider.findById(job.providerId);

        if (
            !provider ||
            provider.verificationStatus !== "VERIFIED" ||
            !provider.isApproved
        ) {
            return res.status(403).json({
                success: false,
                message: "Provider is not approved"
            });
        }

        // req.student comes from checkStatusStudent middleware
        const existingApplication = await Application.findOne({
            jobId,
            studentId: req.student._id
        });

        if (existingApplication) {
            return res.status(400).json({
                success: false,
                message: "You have already applied for this job"
            });
        }

        const acceptedCount = await Application.countDocuments({
            jobId,
            status: "ACCEPTED"
        });

        if (acceptedCount >= job.requiredStudents) {
            return res.status(400).json({
                success: false,
                message: "All positions for this job are filled"
            });
        }

        const application = await Application.create({
            jobId,
            studentId: req.student._id,
            providerId: job.providerId,
            coverLetter: coverLetter || "",
            status: "PENDING"
        });

        return res.status(201).json({
            success: true,
            message: "Job application submitted successfully",
            application
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "You have already applied for this job"
            });
        }

        console.error("APPLY JOB ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to apply for job"
        });
    }
};



export const getMyApplications = async (req, res) => {
    try {
        const applications = await Application.find({
            studentId: req.student._id
        })
            .populate("jobId")
            .populate("providerId", "name businessName email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: applications.length,
            applications
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch applications"
        });
    }
};


export const getJobApplications = async (req, res) => {
    try {
        const { jobId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(jobId);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        if (req.user.role === "PROVIDER") {
            const provider = await Provider.findOne({
                userId: req.user.id
            });

            if (
                !provider ||
                job.providerId.toString() !== provider._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot view applications for this job"
                });
            }
        }

        const applications = await Application.find({
            jobId
        })
            .populate({
                path: "studentId",
                populate: {
                    path: "userId",
                    select: "username email phone"
                }
            })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: applications.length,
            applications
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch job applications"
        });
    }
};



export const updateApplicationStatus = async (req, res) => {
    try {
        const { applicationId } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(applicationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID"
            });
        }

        if (!["ACCEPTED", "REJECTED"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be ACCEPTED or REJECTED"
            });
        }

        const application = await Application.findById(applicationId);

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        if (req.user.role === "PROVIDER") {
            const provider = await Provider.findOne({
                userId: req.user.id
            });

            if (
                !provider ||
                application.providerId.toString() !== provider._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot manage this application"
                });
            }

            if (
                provider.verificationStatus !== "VERIFIED" ||
                !provider.isApproved
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Provider is not approved"
                });
            }
        }

        if (application.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Application has already been processed"
            });
        }

        const job = await Job.findById(application.jobId);

        if (!job || job.status !== "PUBLISHED") {
            return res.status(400).json({
                success: false,
                message: "This job is no longer available"
            });
        }

        if (status === "ACCEPTED") {
            const acceptedCount = await Application.countDocuments({
                jobId: application.jobId,
                status: "ACCEPTED"
            });

            if (acceptedCount >= job.requiredStudents) {
                return res.status(400).json({
                    success: false,
                    message: "All positions for this job are filled"
                });
            }

            // Create assignment before accepting application.
            // The unique applicationId prevents duplicate assignments.
            await Assignment.create({
                applicationId: application._id,
                jobId: application.jobId,
                studentId: application.studentId,
                providerId: application.providerId,
                status: "ASSIGNED"
            });
        }

        application.status = status;
        application.reviewedAt = new Date();

        await application.save();

        return res.status(200).json({
            success: true,
            message: `Application ${status.toLowerCase()} successfully`,
            application
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "An assignment already exists for this application"
            });
        }

        console.error("UPDATE APPLICATION ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update application"
        });
    }
};



export const withdrawApplication = async (req, res) => {
    try {
        const { applicationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(applicationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID"
            });
        }

        const application = await Application.findOne({
            _id: applicationId,
            studentId: req.student._id
        });

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        if (application.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending applications can be withdrawn"
            });
        }

        application.status = "WITHDRAWN";

        await application.save();

        return res.status(200).json({
            success: true,
            message: "Application withdrawn successfully"
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to withdraw application"
        });
    }
};

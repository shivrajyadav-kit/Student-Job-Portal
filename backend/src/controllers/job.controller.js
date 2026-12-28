
import mongoose from "mongoose";
import Job from "../models/Job.js";
import Provider from "../models/Provider.js";
import Student from "../models/Student.js";

// =====================================
// CREATE JOB
// ADMIN can create for any provider
// PROVIDER can create for own account
// =====================================

export const createJob = async (req, res) => {
    try {
        let provider;

        if (req.user.role === "ADMIN") {
            const { providerId } = req.body;

            if (!providerId || !mongoose.Types.ObjectId.isValid(providerId)) {
                return res.status(400).json({
                    success: false,
                    message: "Valid providerId is required"
                });
            }

            provider = await Provider.findById(providerId);
        } else if (req.user.role === "PROVIDER") {
            provider = await Provider.findOne({
                userId: req.user.id
            });
        }

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found"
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

        const {
            title,
            description,
            category,
            paymentAmount,
            paymentType,
            location,
            latitude,
            longitude,
            workDate,
            startTime,
            endTime,
            requiredStudents
        } = req.body;

        if (
            !title?.trim() ||
            !description?.trim() ||
            !category?.trim() ||
            paymentAmount === undefined ||
            !paymentType ||
            !location?.address ||
            !location?.city ||
            !location?.state ||
            !location?.pincode ||
            latitude === undefined ||
            longitude === undefined ||
            !workDate ||
            !startTime ||
            !endTime ||
            requiredStudents === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required job details"
            });
        }

        if (
            typeof paymentAmount !== "number" ||
            !Number.isFinite(paymentAmount) ||
            paymentAmount <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment amount"
            });
        }

        if (!["HOURLY", "DAILY", "FIXED"].includes(paymentType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment type"
            });
        }

        if (
            typeof latitude !== "number" ||
            typeof longitude !== "number" ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid location coordinates"
            });
        }

        if (
            !Number.isInteger(requiredStudents) ||
            requiredStudents < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Required students must be a positive integer"
            });
        }

        const parsedDate = new Date(workDate);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate <= new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Work date must be in the future"
            });
        }

        const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

        if (
            !timeRegex.test(startTime) ||
            !timeRegex.test(endTime) ||
            startTime >= endTime
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid working hours"
            });
        }

        const job = await Job.create({
            providerId: provider._id,
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            paymentAmount,
            paymentType,
            location,
            latitude,
            longitude,
            workDate: parsedDate,
            startTime,
            endTime,
            requiredStudents,
            status: "DRAFT"
        });

        return res.status(201).json({
            success: true,
            message: "Job created successfully",
            job
        });

    } catch (error) {
        console.error("CREATE JOB ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create job"
        });
    }
};


// =====================================
// GET ALL PUBLISHED JOBS
// STUDENT
// =====================================

export const getAllJobs = async (req, res) => {
    try {
        const jobs = await Job.find({
            status: "PUBLISHED"
        })
            .populate("providerId", "name businessName providerType city")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: jobs.length,
            jobs
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch jobs"
        });
    }
};


// =====================================
// GET SINGLE JOB
// =====================================

export const getJobById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(id)
            .populate("providerId", "name businessName providerType city");

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        if (job.status !== "PUBLISHED") {
            let canViewUnpublished = req.user?.role === "ADMIN";
            if (req.user?.role === "PROVIDER") {
                const provider = await Provider.findOne({ userId: req.user.id });
                canViewUnpublished =
                    provider && job.providerId.toString() === provider._id.toString();
            }
            if (!canViewUnpublished) {
                return res.status(404).json({
                    success: false,
                    message: "Job not found"
                });
            }
        }

        return res.status(200).json({
            success: true,
            job
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch job"
        });
    }
};


// =====================================
// GET PROVIDER JOBS
// =====================================

export const getProviderJobs = async (req, res) => {
    try {
        let provider;

        if (req.user.role === "ADMIN") {
            const { providerId } = req.query;

            if (!providerId ||
                !mongoose.Types.ObjectId.isValid(providerId)) {
                return res.status(400).json({
                    success: false,
                    message: "Valid providerId is required"
                });
            }

            provider = await Provider.findById(providerId);
        } else {
            provider = await Provider.findOne({
                userId: req.user.id
            });
        }

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider not found"
            });
        }

        const jobs = await Job.find({
            providerId: provider._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: jobs.length,
            jobs
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch provider jobs"
        });
    }
};


// =====================================
// PUBLISH JOB
// ADMIN / PROVIDER
// =====================================

export const publishJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(id);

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
                    message: "You cannot publish another provider's job"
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

        if (job.status !== "DRAFT") {
            return res.status(400).json({
                success: false,
                message: "Only draft jobs can be published"
            });
        }

        job.status = "PUBLISHED";
        await job.save();

        return res.status(200).json({
            success: true,
            message: "Job published successfully",
            job
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to publish job"
        });
    }
};


// =====================================
// CANCEL JOB
// =====================================

export const cancelJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(id);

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
                    message: "You cannot cancel another provider's job"
                });
            }
        }

        if (["CANCELLED", "COMPLETED"].includes(job.status)) {
            return res.status(400).json({
                success: false,
                message: "Job cannot be cancelled"
            });
        }

        job.status = "CANCELLED";
        await job.save();

        return res.status(200).json({
            success: true,
            message: "Job cancelled successfully",
            job
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to cancel job"
        });
    }
};


// =====================================
// DELETE JOB
// ADMIN ONLY
// =====================================

export const deleteJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findByIdAndDelete(id);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job deleted successfully"
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete job"
        });
    }
};


// =====================================
// UPDATE JOB
// ADMIN / PROVIDER
// =====================================

export const updateJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(id);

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
                    message: "You cannot update another provider's job"
                });
            }
        }

        if (job.status !== "DRAFT") {
            return res.status(400).json({
                success: false,
                message: "Only draft jobs can be updated"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "category",
            "paymentAmount",
            "paymentType",
            "location",
            "latitude",
            "longitude",
            "workDate",
            "startTime",
            "endTime",
            "requiredStudents"
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                job[field] = req.body[field];
            }
        }

        await job.save();

        return res.status(200).json({
            success: true,
            message: "Job updated successfully",
            job
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to update job"
        });
    }
};

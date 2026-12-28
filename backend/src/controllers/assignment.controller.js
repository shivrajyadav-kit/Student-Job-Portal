
import mongoose from "mongoose";

import Assignment from "../models/Assignment.js";
import Provider from "../models/Provider.js";
import Student from "../models/Student.js";
import Job from "../models/Job.js";


const getProvider = async (userId) => {
    return Provider.findOne({ userId });
};


// Student views own assignments
export const getMyAssignments = async (req, res) => {
    try {
        const assignments = await Assignment.find({
            studentId: req.student._id
        })
            .populate("jobId")
            .populate("providerId", "name businessName")
            .populate("applicationId")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: assignments.length,
            assignments
        });

    } catch (error) {
        console.error("MY ASSIGNMENTS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch assignments"
        });
    }
};


// Provider views assigned students
export const getProviderAssignments = async (req, res) => {
    try {
        const provider = await getProvider(req.user.id);

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found"
            });
        }

        const assignments = await Assignment.find({
            providerId: provider._id
        })
            .populate("jobId")
            .populate({
                path: "studentId",
                populate: {
                    path: "userId",
                    select: "username email phone"
                }
            })
            .populate("applicationId")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: assignments.length,
            assignments
        });

    } catch (error) {
        console.error("PROVIDER ASSIGNMENTS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch assignments"
        });
    }
};


// View assignment details
export const getAssignmentById = async (req, res) => {
    try {
        const { assignmentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        let query = { _id: assignmentId };

        if (req.user.role === "STUDENT") {
            query.studentId = req.student._id;
        }

        if (req.user.role === "PROVIDER") {
            const provider = await getProvider(req.user.id);

            if (!provider) {
                return res.status(404).json({
                    success: false,
                    message: "Provider profile not found"
                });
            }

            query.providerId = provider._id;
        }

        const assignment = await Assignment.findOne(query)
            .populate("jobId")
            .populate("studentId")
            .populate("providerId")
            .populate("applicationId");

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        return res.status(200).json({
            success: true,
            assignment
        });

    } catch (error) {
        console.error("ASSIGNMENT DETAILS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch assignment"
        });
    }
};


// Provider starts assignment
export const startAssignment = async (req, res) => {
    try {
        const { assignmentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const provider = await getProvider(req.user.id);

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

        const assignment = await Assignment.findOneAndUpdate(
            {
                _id: assignmentId,
                providerId: provider._id,
                status: "ASSIGNED"
            },
            {
                $set: {
                    status: "IN_PROGRESS",
                    startedAt: new Date()
                }
            },
            { new: true }
        );

        if (!assignment) {
            return res.status(400).json({
                success: false,
                message: "Assignment not found or cannot be started"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Assignment started successfully",
            assignment
        });

    } catch (error) {
        console.error("START ASSIGNMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to start assignment"
        });
    }
};


// Provider completes assignment
export const completeAssignment = async (req, res) => {
    try {
        const { assignmentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const provider = await getProvider(req.user.id);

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

        const assignment = await Assignment.findOneAndUpdate(
            {
                _id: assignmentId,
                providerId: provider._id,
                status: "IN_PROGRESS"
            },
            {
                $set: {
                    status: "COMPLETED",
                    completedAt: new Date()
                }
            },
            { new: true }
        );

        if (!assignment) {
            return res.status(400).json({
                success: false,
                message: "Assignment not found or cannot be completed"
            });
        }

        // Update student's completed job count
        await Student.findByIdAndUpdate(
            assignment.studentId,
            { $inc: { completedJobs: 1 } }
        );

        return res.status(200).json({
            success: true,
            message: "Assignment completed successfully",
            assignment
        });

    } catch (error) {
        console.error("COMPLETE ASSIGNMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to complete assignment"
        });
    }
};


// Provider cancels assignment
export const cancelAssignment = async (req, res) => {
    try {
        const { assignmentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const provider = await getProvider(req.user.id);

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found"
            });
        }

        const assignment = await Assignment.findOneAndUpdate(
            {
                _id: assignmentId,
                providerId: provider._id,
                status: { $in: ["ASSIGNED", "IN_PROGRESS"] }
            },
            {
                $set: { status: "CANCELLED" }
            },
            { new: true }
        );

        if (!assignment) {
            return res.status(400).json({
                success: false,
                message: "Assignment cannot be cancelled"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Assignment cancelled successfully",
            assignment
        });

    } catch (error) {
        console.error("CANCEL ASSIGNMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to cancel assignment"
        });
    }
};

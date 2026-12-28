
import mongoose from "mongoose";

import Dispute from "../models/Dispute.js";
import Assignment from "../models/Assignment.js";
import Payment from "../models/Payment.js";
import Provider from "../models/Provider.js";


export const createDispute = async (req, res) => {
    try {
        const {
            assignmentId,
            category,
            subject,
            description,
            paymentId
        } = req.body;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const validCategories = [
            "PAYMENT",
            "ATTENDANCE",
            "JOB",
            "CANCELLATION",
            "OTHER"
        ];

        if (!validCategories.includes(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid dispute category"
            });
        }

        if (
            !subject?.trim() ||
            !description?.trim() ||
            description.length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid subject and description are required"
            });
        }

        const assignment = await Assignment.findById(assignmentId);

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        let againstUser;

        if (req.user.role === "STUDENT") {
            if (
                assignment.studentId.toString() !==
                req.student._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot dispute this assignment"
                });
            }

            const provider = await Provider.findById(
                assignment.providerId
            );

            againstUser = provider?.userId;

        } else {
            const provider = await Provider.findOne({
                userId: req.user.id
            });

            if (
                !provider ||
                assignment.providerId.toString() !== provider._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot dispute this assignment"
                });
            }

            const student = await mongoose.model("Student").findById(
                assignment.studentId
            );

            againstUser = student?.userId;
        }

        if (!againstUser) {
            return res.status(404).json({
                success: false,
                message: "Other participant not found"
            });
        }

        let validPaymentId = null;

        if (paymentId) {
            if (!mongoose.Types.ObjectId.isValid(paymentId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment ID"
                });
            }

            const payment = await Payment.findOne({
                _id: paymentId,
                assignmentId: assignment._id
            });

            if (!payment) {
                return res.status(404).json({
                    success: false,
                    message: "Payment not found for this assignment"
                });
            }

            validPaymentId = payment._id;
        }

        const dispute = await Dispute.create({
            assignmentId,
            paymentId: validPaymentId,
            raisedBy: req.user.id,
            againstUser,
            category,
            subject: subject.trim(),
            description: description.trim()
        });

        return res.status(201).json({
            success: true,
            message: "Dispute submitted successfully",
            dispute
        });

    } catch (error) {
        console.error("CREATE DISPUTE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create dispute"
        });
    }
};


// Student / Provider views own disputes
export const getMyDisputes = async (req, res) => {
    try {
        const disputes = await Dispute.find({
            raisedBy: req.user.id
        })
            .populate("assignmentId")
            .populate("paymentId")
            .populate("againstUser", "username email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: disputes.length,
            disputes
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch disputes"
        });
    }
};


// Admin views all disputes
export const getAllDisputes = async (req, res) => {
    try {
        const disputes = await Dispute.find()
            .populate("raisedBy", "username email role")
            .populate("againstUser", "username email role")
            .populate("assignmentId")
            .populate("paymentId")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: disputes.length,
            disputes
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch disputes"
        });
    }
};


// Admin resolves or rejects dispute
export const resolveDispute = async (req, res) => {
    try {
        const { disputeId } = req.params;
        const { status, adminRemarks } = req.body;

        if (!mongoose.Types.ObjectId.isValid(disputeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid dispute ID"
            });
        }

        if (!["RESOLVED", "REJECTED"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be RESOLVED or REJECTED"
            });
        }

        if (!adminRemarks?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Admin remarks are required"
            });
        }

        const dispute = await Dispute.findOneAndUpdate(
            {
                _id: disputeId,
                status: { $in: ["OPEN", "UNDER_REVIEW"] }
            },
            {
                $set: {
                    status,
                    adminRemarks: adminRemarks.trim(),
                    resolvedBy: req.user.id,
                    resolvedAt: new Date()
                }
            },
            { new: true }
        );

        if (!dispute) {
            return res.status(404).json({
                success: false,
                message: "Dispute not found or already resolved"
            });
        }

        return res.status(200).json({
            success: true,
            message: `Dispute ${status.toLowerCase()} successfully`,
            dispute
        });

    } catch (error) {
        console.error("RESOLVE DISPUTE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to resolve dispute"
        });
    }
};


import mongoose from "mongoose";

import Payment from "../models/Payment.js";
import Assignment from "../models/Assignment.js";
import Job from "../models/Job.js";
import Provider from "../models/Provider.js";

import {
    createRazorpayOrder,
    verifyRazorpaySignature
} from "../services/payment.service.js";


export const createPaymentOrder = async (req, res) => {
    try {
        const { assignmentId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const provider = await Provider.findOne({
            userId: req.user.id
        });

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

        const assignment = await Assignment.findById(assignmentId);

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        if (
            assignment.providerId.toString() !== provider._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot pay for this assignment"
            });
        }

        if (assignment.status !== "COMPLETED") {
            return res.status(400).json({
                success: false,
                message: "Assignment must be completed before payment"
            });
        }

        const existingPayment = await Payment.findOne({
            assignmentId: assignment._id
        });

        if (existingPayment) {
            if (existingPayment.paymentStatus === "COMPLETED") {
                return res.status(400).json({
                    success: false,
                    message: "Payment has already been completed"
                });
            }

            if (existingPayment.paymentStatus === "PENDING") {
                return res.status(200).json({
                    success: true,
                    message: "Pending payment already exists",
                    payment: existingPayment
                });
            }

            return res.status(400).json({
                success: false,
                message: "Existing payment requires review"
            });
        }

        const job = await Job.findById(assignment.jobId);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        // Attendance-based calculations will be added later.
        if (job.paymentType !== "FIXED") {
            return res.status(400).json({
                success: false,
                message: "Hourly and daily payments require verified attendance"
            });
        }

        const amount = job.paymentAmount;

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid job payment amount"
            });
        }

        const payment = await Payment.create({
            assignmentId: assignment._id,
            jobId: assignment.jobId,
            studentId: assignment.studentId,
            providerId: assignment.providerId,
            amount,
            paymentStatus: "PENDING"
        });

        try {
            const order = await createRazorpayOrder({
                amount,
                receipt: `payment_${payment._id}`
            });

            payment.razorpayOrderId = order.id;

            await payment.save();

            return res.status(201).json({
                success: true,
                message: "Payment order created",
                payment,
                razorpay: {
                    key: process.env.RAZORPAY_KEY_ID,
                    orderId: order.id,
                    amount: order.amount,
                    currency: order.currency
                }
            });

        } catch (error) {
            await Payment.deleteOne({ _id: payment._id });
            throw error;
        }

    } catch (error) {
        console.error("CREATE PAYMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create payment order"
        });
    }
};


export const verifyPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment verification details are required"
            });
        }

        const payment = await Payment.findOne({
            razorpayOrderId: razorpay_order_id
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment record not found"
            });
        }

        const provider = await Provider.findOne({
            userId: req.user.id
        });

        if (
            !provider ||
            payment.providerId.toString() !== provider._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot verify this payment"
            });
        }

        if (payment.paymentStatus === "COMPLETED") {
            return res.status(200).json({
                success: true,
                message: "Payment already verified",
                payment
            });
        }

        if (payment.paymentStatus !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Payment cannot be verified in its current state"
            });
        }

        const isValid = verifyRazorpaySignature({
            orderId: razorpay_order_id,
            paymentId: razorpay_payment_id,
            signature: razorpay_signature
        });

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment signature"
            });
        }

        // Verify the actual payment status with Razorpay.
        const razorpay = (await import("../services/payment.service.js")).default;

        const gatewayPayment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        if (
            gatewayPayment.order_id !== razorpay_order_id ||
            gatewayPayment.status !== "captured" ||
            gatewayPayment.amount !== Math.round(payment.amount * 100) ||
            gatewayPayment.currency !== payment.currency
        ) {
            return res.status(400).json({
                success: false,
                message: "Razorpay payment is not captured or does not match"
            });
        }

        payment.paymentStatus = "COMPLETED";
        payment.razorpayPaymentId = razorpay_payment_id;
        payment.paidAt = new Date();

        await payment.save();

        return res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            payment
        });

    } catch (error) {
        console.error("VERIFY PAYMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Payment verification failed"
        });
    }
};


export const getMyPayments = async (req, res) => {
    try {
        const payments = await Payment.find({
            studentId: req.student._id
        })
            .populate("jobId")
            .populate("providerId", "name businessName")
            .populate("assignmentId")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: payments.length,
            payments
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch payments"
        });
    }
};


export const getProviderPayments = async (req, res) => {
    try {
        const provider = await Provider.findOne({
            userId: req.user.id
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found"
            });
        }

        const payments = await Payment.find({
            providerId: provider._id
        })
            .populate("jobId")
            .populate("studentId")
            .populate("assignmentId")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: payments.length,
            payments
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch provider payments"
        });
    }
};

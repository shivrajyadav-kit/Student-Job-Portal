
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        assignmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Assignment",
            required: true,
            unique: true
        },

        jobId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        },

        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },

        providerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Provider",
            required: true
        },

        amount: {
            type: Number,
            required: true,
            min: 0.01
        },

        currency: {
            type: String,
            default: "INR"
        },

        paymentMethod: {
            type: String,
            enum: ["RAZORPAY"],
            default: "RAZORPAY"
        },

        paymentStatus: {
            type: String,
            enum: [
                "PENDING",
                "PROCESSING",
                "COMPLETED",
                "FAILED",
                "REFUNDED"
            ],
            default: "PENDING"
        },

        razorpayOrderId: {
            type: String,
            unique: true,
            sparse: true
        },

        razorpayPaymentId: {
            type: String,
            default: null
        },

        paidAt: {
            type: Date,
            default: null
        },

        failureReason: {
            type: String,
            default: null
        }
    },
    {
        timestamps: true
    }
);

paymentSchema.index({ studentId: 1, paymentStatus: 1 });
paymentSchema.index({ providerId: 1, paymentStatus: 1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;

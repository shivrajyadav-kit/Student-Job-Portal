
import mongoose from "mongoose";

const disputeSchema = new mongoose.Schema(
    {
        assignmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Assignment",
            required: true
        },

        paymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Payment",
            default: null
        },

        raisedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "userModel",
            required: true
        },

        againstUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "userModel",
            required: true
        },

        category: {
            type: String,
            enum: [
                "PAYMENT",
                "ATTENDANCE",
                "JOB",
                "CANCELLATION",
                "OTHER"
            ],
            required: true
        },

        subject: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000
        },

        status: {
            type: String,
            enum: [
                "OPEN",
                "UNDER_REVIEW",
                "RESOLVED",
                "REJECTED"
            ],
            default: "OPEN"
        },

        adminRemarks: {
            type: String,
            default: ""
        },

        resolvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "userModel",
            default: null
        },

        resolvedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

disputeSchema.index({ raisedBy: 1, status: 1 });
disputeSchema.index({ status: 1, createdAt: -1 });

const Dispute = mongoose.model("Dispute", disputeSchema);

export default Dispute;

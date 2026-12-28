
import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
    {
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

        coverLetter: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "PENDING",
                "ACCEPTED",
                "REJECTED",
                "WITHDRAWN"
            ],
            default: "PENDING"
        },

        appliedAt: {
            type: Date,
            default: Date.now
        },

        reviewedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// One application per student per job
applicationSchema.index(
    { jobId: 1, studentId: 1 },
    { unique: true }
);

applicationSchema.index({ providerId: 1, status: 1 });
applicationSchema.index({ studentId: 1, status: 1 });

const Application = mongoose.model(
    "Application",
    applicationSchema
);

export default Application;

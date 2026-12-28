
import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
    {
        applicationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Application",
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

        status: {
            type: String,
            enum: [
                "ASSIGNED",
                "IN_PROGRESS",
                "COMPLETED",
                "CANCELLED"
            ],
            default: "ASSIGNED"
        },

        startedAt: {
            type: Date,
            default: null
        },

        completedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

assignmentSchema.index({ studentId: 1, status: 1 });
assignmentSchema.index({ providerId: 1, status: 1 });

const Assignment = mongoose.model(
    "Assignment",
    assignmentSchema
);

export default Assignment;

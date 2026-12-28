
import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "userModel",
            required: true,
            unique: true
        },

        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true
        },

        enrollmentNumber: {
            type: String,
            required: true,
            trim: true
        },

        course: {
            type: String,
            required: true
        },

        branch: {
            type: String,
            required: true
        },

        currentYear: {
            type: Number,
            required: true,
            min: 1,
            max: 4
        },

        expectedGraduationDate: {
            type: Date,
            required: true
        },

        collegeIdDocument: {
            type: String,
            required: true
        },

        verificationStatus: {
            type: String,
            enum: ["PENDING", "VERIFIED", "REJECTED", "EXPIRED"],
            default: "PENDING"
        },

        enrollmentStatus: {
            type: String,
            enum: ["CURRENT", "GRADUATED", "EXPIRED"],
            default: "CURRENT"
        },

        skills: [{
            type: String
        }],

        preferredWorkRadius: {
            type: Number,
            default: 5,
            min: 1,
            max: 20
        },

        completedJobs: {
            type: Number,
            default: 0
        },

        totalEarnings: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate enrollment numbers within the same college
studentSchema.index(
    { collegeId: 1, enrollmentNumber: 1 },
    { unique: true }
);

export default mongoose.model("Student", studentSchema);


import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
    {
        assignmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Assignment",
            required: true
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

        attendanceDate: {
            type: Date,
            required: true
        },

        checkInAt: {
            type: Date,
            default: null
        },

        checkOutAt: {
            type: Date,
            default: null
        },

        totalHours: {
            type: Number,
            default: 0,
            min: 0
        },

        status: {
            type: String,
            enum: ["PRESENT", "ABSENT"],
            default: "PRESENT"
        },

        verificationStatus: {
            type: String,
            enum: ["PENDING", "VERIFIED", "REJECTED"],
            default: "PENDING"
        },

        verifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Provider",
            default: null
        },

        verifiedAt: {
            type: Date,
            default: null
        },

        rejectionReason: {
            type: String,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// One attendance record per assignment per calendar day
attendanceSchema.index(
    { assignmentId: 1, attendanceDate: 1 },
    { unique: true }
);

attendanceSchema.index({ studentId: 1, attendanceDate: -1 });
attendanceSchema.index({ providerId: 1, verificationStatus: 1 });

const Attendance = mongoose.model("Attendance", attendanceSchema);

export default Attendance;


import mongoose from "mongoose";

import Attendance from "../models/Attendance.js";
import Assignment from "../models/Assignment.js";
import Provider from "../models/Provider.js";


const getDayRange = (date = new Date()) => {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return { start, end };
};


// Student check-in
export const checkIn = async (req, res) => {
    try {
        const { assignmentId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const assignment = await Assignment.findOne({
            _id: assignmentId,
            studentId: req.student._id,
            status: "IN_PROGRESS"
        });

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Active assignment not found"
            });
        }

        const now = new Date();
        const { start, end } = getDayRange(now);

        const existing = await Attendance.findOne({
            assignmentId,
            attendanceDate: {
                $gte: start,
                $lt: end
            }
        });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Attendance already exists for today"
            });
        }

        const attendance = await Attendance.create({
            assignmentId,
            jobId: assignment.jobId,
            studentId: assignment.studentId,
            providerId: assignment.providerId,
            attendanceDate: start,
            checkInAt: now
        });

        return res.status(201).json({
            success: true,
            message: "Check-in successful",
            attendance
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Attendance already recorded for today"
            });
        }

        console.error("CHECK IN ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to check in"
        });
    }
};


// Student check-out
export const checkOut = async (req, res) => {
    try {
        const { attendanceId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(attendanceId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance ID"
            });
        }

        const now = new Date();

        const attendance = await Attendance.findOne({
            _id: attendanceId,
            studentId: req.student._id,
            checkOutAt: null,
            verificationStatus: "PENDING"
        });

        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: "Active attendance record not found"
            });
        }

        if (!attendance.checkInAt || now <= attendance.checkInAt) {
            return res.status(400).json({
                success: false,
                message: "Invalid check-out time"
            });
        }

        const totalMilliseconds =
            now.getTime() - attendance.checkInAt.getTime();

        const totalHours = Number(
            (totalMilliseconds / (1000 * 60 * 60)).toFixed(2)
        );

        attendance.checkOutAt = now;
        attendance.totalHours = totalHours;

        await attendance.save();

        return res.status(200).json({
            success: true,
            message: "Check-out successful",
            attendance
        });

    } catch (error) {
        console.error("CHECK OUT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to check out"
        });
    }
};


// Provider verifies attendance
export const verifyAttendance = async (req, res) => {
    try {
        const { attendanceId } = req.params;
        const { status, rejectionReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(attendanceId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance ID"
            });
        }

        if (!["VERIFIED", "REJECTED"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be VERIFIED or REJECTED"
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

        const attendance = await Attendance.findOne({
            _id: attendanceId,
            providerId: provider._id,
            verificationStatus: "PENDING",
            checkOutAt: { $ne: null }
        });

        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: "Attendance not found or not ready for verification"
            });
        }

        if (status === "REJECTED" && !rejectionReason?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a rejection reason"
            });
        }

        attendance.verificationStatus = status;
        attendance.verifiedBy = provider._id;
        attendance.verifiedAt = new Date();
        attendance.rejectionReason =
            status === "REJECTED" ? rejectionReason.trim() : null;

        await attendance.save();

        return res.status(200).json({
            success: true,
            message: `Attendance ${status.toLowerCase()} successfully`,
            attendance
        });

    } catch (error) {
        console.error("VERIFY ATTENDANCE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to verify attendance"
        });
    }
};


// Student views own attendance
export const getMyAttendance = async (req, res) => {
    try {
        const attendance = await Attendance.find({
            studentId: req.student._id
        })
            .populate("jobId")
            .populate("assignmentId")
            .populate("providerId", "name businessName")
            .sort({ attendanceDate: -1 });

        return res.status(200).json({
            success: true,
            count: attendance.length,
            attendance
        });

    } catch (error) {
        console.error("MY ATTENDANCE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch attendance"
        });
    }
};


// Provider views attendance for verification
export const getProviderAttendance = async (req, res) => {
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

        const attendance = await Attendance.find({
            providerId: provider._id
        })
            .populate("studentId")
            .populate("jobId")
            .populate("assignmentId")
            .sort({ attendanceDate: -1 });

        return res.status(200).json({
            success: true,
            count: attendance.length,
            attendance
        });

    } catch (error) {
        console.error("PROVIDER ATTENDANCE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch attendance"
        });
    }
};

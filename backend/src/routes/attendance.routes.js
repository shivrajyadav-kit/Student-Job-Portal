
import express from "express";

import { protect } from "../middleware/auth.js";
import { authrizeRoles } from "../middleware/role.js";
import { checkStatusStudent } from "../middleware/student.js";

import {
    checkIn,
    checkOut,
    verifyAttendance,
    getMyAttendance,
    getProviderAttendance
} from "../controllers/attendance.controller.js";

const router = express.Router();

// Student check-in
router.post(
    "/attendance/check-in",
    protect,
    authrizeRoles("STUDENT"),
    checkStatusStudent,
    checkIn
);

// Student check-out
router.patch(
    "/attendance/:attendanceId/check-out",
    protect,
    authrizeRoles("STUDENT"),
    checkStatusStudent,
    checkOut
);

// Provider verifies attendance
router.patch(
    "/attendance/:attendanceId/verify",
    protect,
    authrizeRoles("PROVIDER"),
    verifyAttendance
);

// Student attendance history
router.get(
    "/attendance/my",
    protect,
    authrizeRoles("STUDENT"),
    checkStatusStudent,
    getMyAttendance
);

// Provider attendance history
router.get(
    "/attendance/provider",
    protect,
    authrizeRoles("PROVIDER"),
    getProviderAttendance
);

export default router;

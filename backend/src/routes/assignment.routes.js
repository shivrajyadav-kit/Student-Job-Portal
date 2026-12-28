
import express from "express";

import { protect } from "../middleware/auth.js";
import { authrizeRoles } from "../middleware/role.js";
import { checkStatusStudent } from "../middleware/student.js";

import {
    getMyAssignments,
    getProviderAssignments,
    getAssignmentById,
    startAssignment,
    completeAssignment,
    cancelAssignment
} from "../controllers/assignment.controller.js";

const router = express.Router();

// Student views own assignments
router.get(
    "/assignments/my",
    protect,
    authrizeRoles("STUDENT"),
    checkStatusStudent,
    getMyAssignments
);

// Provider views assigned students
router.get(
    "/assignments/provider",
    protect,
    authrizeRoles("PROVIDER"),
    getProviderAssignments
);

// Student / Provider views assignment details
router.get(
    "/assignments/:assignmentId",
    protect,
    authrizeRoles("STUDENT", "PROVIDER"),
    async (req, res, next) => {
        if (req.user.role === "STUDENT") {
            return checkStatusStudent(req, res, next);
        }
        next();
    },
    getAssignmentById
);

// Provider starts work
router.patch(
    "/assignments/:assignmentId/start",
    protect,
    authrizeRoles("PROVIDER"),
    startAssignment
);

// Provider completes work
router.patch(
    "/assignments/:assignmentId/complete",
    protect,
    authrizeRoles("PROVIDER"),
    completeAssignment
);

// Provider cancels assignment
router.patch(
    "/assignments/:assignmentId/cancel",
    protect,
    authrizeRoles("PROVIDER"),
    cancelAssignment
);

export default router;

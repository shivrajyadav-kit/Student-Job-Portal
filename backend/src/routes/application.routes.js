
import express from "express";

import { protect } from "../middleware/auth.js";
import { authrizeRoles } from "../middleware/role.js";
import { checkStatusStudent } from "../middleware/student.js";

import {
    applyForJob,
    getMyApplications,
    getJobApplications,
    updateApplicationStatus,
    withdrawApplication
} from "../controllers/application.controller.js";

const router = express.Router();

// Student applies for job
router.post(
    "/jobs/:jobId/apply",
    protect,
    authrizeRoles("STUDENT"),
    checkStatusStudent,
    applyForJob
);

// Student views own applications
router.get(
    "/applications/my",
    protect,
    authrizeRoles("STUDENT"),
    checkStatusStudent,
    getMyApplications
);

// Provider / Admin views job applications
router.get(
    "/jobs/:jobId/applications",
    protect,
    authrizeRoles("PROVIDER", "ADMIN"),
    getJobApplications
);

// Provider / Admin accepts or rejects
router.patch(
    "/applications/:applicationId/status",
    protect,
    authrizeRoles("PROVIDER", "ADMIN"),
    updateApplicationStatus
);

// Student withdraws application
router.patch(
    "/applications/:applicationId/withdraw",
    protect,
    authrizeRoles("STUDENT"),
    checkStatusStudent,
    withdrawApplication
);

export default router;

import express from "express";
import { protect } from "../middleware/auth.js";
import {authrizeRoles} from "../middleware/role.js";
import {
    createJob,
    getAllJobs,
    getJobById,
    getProviderJobs,
    publishJob,
    updateJob,
    cancelJob
} from "../controllers/job.controller.js";

const router = express.Router();

router.get("/jobs", getAllJobs);
router.get("/jobs/:id", getJobById);
router.get(
    "/provider/jobs",
    protect,
    authrizeRoles("PROVIDER", "ADMIN"),
    getProviderJobs
);
router.post("/jobs",protect,authrizeRoles("PROVIDER"), createJob);
router.patch(
    "/jobs/:id/publish",
    protect,
    authrizeRoles("PROVIDER", "ADMIN"),
    publishJob
);
router.patch(
    "/jobs/:id/cancel",
    protect,
    authrizeRoles("PROVIDER", "ADMIN"),
    cancelJob
);
router.patch(
    "/jobs/:id",
    protect,
    authrizeRoles("PROVIDER", "ADMIN"),
    updateJob
);
export default router;
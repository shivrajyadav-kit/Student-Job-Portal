
import express from "express";

import { protect } from "../middleware/auth.js";
import { authrizeRoles } from "../middleware/role.js";
import { checkStatusStudent } from "../middleware/student.js";

import {
    createRating,
    getAssignmentRatings
} from "../controllers/rating.controller.js";

const router = express.Router();

router.post(
    "/ratings",
    protect,
    authrizeRoles("STUDENT", "PROVIDER"),
    async (req, res, next) => {
        if (req.user.role === "STUDENT") {
            return checkStatusStudent(req, res, next);
        }
        next();
    },
    createRating
);

router.get(
    "/ratings/assignment/:assignmentId",
    protect,
    authrizeRoles("STUDENT", "PROVIDER"),
    async (req, res, next) => {
        if (req.user.role === "STUDENT") {
            return checkStatusStudent(req, res, next);
        }
        next();
    },
    getAssignmentRatings
);

export default router;

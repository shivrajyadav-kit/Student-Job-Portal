
import express from "express";

import { protect } from "../middleware/auth.js";
import { authrizeRoles } from "../middleware/role.js";
import { checkStatusStudent } from "../middleware/student.js";

import {
    createDispute,
    getMyDisputes,
    getAllDisputes,
    resolveDispute
} from "../controllers/dispute.controller.js";

const router = express.Router();

const verifyStudent = (req, res, next) => {
    if (req.user.role === "STUDENT") {
        return checkStatusStudent(req, res, next);
    }

    next();
};

router.post(
    "/disputes",
    protect,
    authrizeRoles("STUDENT", "PROVIDER"),
    verifyStudent,
    createDispute
);

router.get(
    "/disputes/my",
    protect,
    authrizeRoles("STUDENT", "PROVIDER"),
    getMyDisputes
);

router.get(
    "/disputes",
    protect,
    authrizeRoles("ADMIN"),
    getAllDisputes
);

router.patch(
    "/disputes/:disputeId/resolve",
    protect,
    authrizeRoles("ADMIN"),
    resolveDispute
);

export default router;

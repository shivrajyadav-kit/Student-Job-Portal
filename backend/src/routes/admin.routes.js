
import express from "express";

import { protect } from "../middleware/auth.js";
import { authrizeRoles } from "../middleware/role.js";

import {
    createProviderAccount,
    getAllProviders
} from "../controllers/admin.controller.js";

const router = express.Router();

router.post(
    "/admin/providers",
    protect,
    authrizeRoles("ADMIN"),
    createProviderAccount
);

router.get(
    "/admin/providers",
    protect,
    authrizeRoles("ADMIN"),
    getAllProviders
);

export default router;

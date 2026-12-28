import express from "express";
import { approveProvider, getPendingProviders, getProviderProfile, registerProvider, rejectProvider, sumbitDocuments, updateProviderProfile } from "../controllers/provider.controller.js";
import { protect } from "../middleware/auth.js";
import { authrizeRoles } from "../middleware/role.js";

const router = express.Router();

router.post(
    "/provider/profile",
    protect,
    authrizeRoles("PROVIDER"),
    registerProvider
);

router.post(
    "/register-provider",
    protect,
    authrizeRoles("ADMIN"),
    registerProvider
);

router.get(
    "/get-provider-profile",
    protect,
    authrizeRoles("PROVIDER"),
    getProviderProfile
);

router.put(
    "/update-provider-profile",
    protect,
    authrizeRoles("PROVIDER"),
    updateProviderProfile
);

router.post(
    "/submit-documents",
    protect,
    authrizeRoles("PROVIDER"),
    sumbitDocuments
);

router.get(
    "/get-pending-provider",
    protect,
    authrizeRoles("ADMIN"),
    getPendingProviders
);

router.post(
    "/approve-provider/:id",
    protect,
    authrizeRoles("ADMIN"),
    approveProvider
);

router.post(
    "/reject-provider/:id",
    protect,
    authrizeRoles("ADMIN"),
    rejectProvider
);


export default router;

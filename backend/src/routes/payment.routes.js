
import express from "express";

import { protect } from "../middleware/auth.js";
import { authrizeRoles } from "../middleware/role.js";
import { checkStatusStudent } from "../middleware/student.js";

import {
    createPaymentOrder,
    verifyPayment,
    getMyPayments,
    getProviderPayments
} from "../controllers/payment.controller.js";

const router = express.Router();

// Provider creates Razorpay order
router.post(
    "/payments/create-order",
    protect,
    authrizeRoles("PROVIDER"),
    createPaymentOrder
);

// Provider verifies Razorpay payment
router.post(
    "/payments/verify",
    protect,
    authrizeRoles("PROVIDER"),
    verifyPayment
);

// Student views payment history
router.get(
    "/payments/my",
    protect,
    authrizeRoles("STUDENT"),
    checkStatusStudent,
    getMyPayments
);

// Provider views payments
router.get(
    "/payments/provider",
    protect,
    authrizeRoles("PROVIDER"),
    getProviderPayments
);

export default router;

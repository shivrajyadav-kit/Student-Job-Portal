import express from 'express';
import { forgotPassword, logout, resetPassword, singnIn, singnUp, verifyOtp } from '../controllers/auth.controller.js';
const router = express.Router();

router.post("/signup",singnUp);
router.post("/signin", singnIn);
router.post("/logout",logout);
router.post("/forgot-password",forgotPassword);
router.post("/verify-otp",verifyOtp);
router.post("/reset-password",resetPassword)
export default router;
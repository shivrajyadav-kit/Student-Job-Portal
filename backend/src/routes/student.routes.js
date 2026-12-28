import express from "express";
import { checkStudentStatus, createStudentProfile, getStudentProfile, updateStudentProfile } from "../controllers/student.controller.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/create-profile",protect, createStudentProfile);
router.get("/get-profile",protect, getStudentProfile);
router.put("/update-profile",protect, updateStudentProfile);
router.get("/check-status",protect, checkStudentStatus);

export default router;






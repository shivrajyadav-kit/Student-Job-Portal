import Student from "../models/Student.js";

export const checkStatusStudent = async (req, res, next) => {
    try {
        const student = await Student.findOne({
            userId: req.user.id
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found"
            });
        }

        if (
            student.verificationStatus !== "VERIFIED" ||
            student.enrollmentStatus !== "CURRENT"
        ) {
            return res.status(403).json({
                success: false,
                message: "Your student account is not eligible"
            });
        }

        req.student = student;

        next();

    } catch (error) {
        console.error("Student Middleware Error:", error);

        return res.status(500).json({
            success: false,
            message: "Student verification failed"
        });
    }
};
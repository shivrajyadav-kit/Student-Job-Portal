import userModel from "../models/User.js";
import Student from "../models/Student.js";
import College from "../models/College.js";


const createStudentProfile = async (req, res) => {
    try {
        console.log("REQUEST BODY:", req.body);

        const userId = req.user.id;

        // Extract correct field names
        const {
            enrollmentNumber,
            collegeId,
            course,
            branch,
            currentYear,
            expectedGraduationDate,
            collegeIdDocument,
            skills,
            preferredWorkRadius
        } = req.body;

        // Validate required fields
        if (
            !enrollmentNumber ||
            !collegeId ||
            !course ||
            !branch ||
            currentYear === undefined ||
            !expectedGraduationDate ||
            !collegeIdDocument
        ) {
            return res.status(400).json({
                message: "Please provide all required fields",
                success: false
            });
        }

        // Find user
        const user = await userModel.findById(userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
                success: false
            });
        }

        // Check role
        if (user.role !== "STUDENT") {
            return res.status(403).json({
                message: "Only students can create student profiles",
                success: false
            });
        }

        // Check existing student
        const existingStudent = await Student.findOne({ userId });

        if (existingStudent) {
            return res.status(400).json({
                message: "Student profile already exists",
                success: false
            });
        }

        // Find college
        const college = await College.findById(collegeId);

        if (!college || !college.isVerified) {
            return res.status(400).json({
                message: "Invalid or unverified college",
                success: false
            });
        }
        console.log("ENROLLMENT NUMBER:", enrollmentNumber);

        console.log("STUDENT DATA:", {
            userId,
            collegeId,
            enrollmentNumber,
            course,
            branch,
            currentYear
        });

        // Create student profile
        const student = await Student.create({
            userId,
            collegeId,
            enrollmentNumber,
            course,
            branch,
            currentYear,
            expectedGraduationDate,
            collegeIdDocument,
            skills: skills || [],
            preferredWorkRadius: preferredWorkRadius ?? 5,
            verificationStatus: "PENDING",
            enrollmentStatus: "CURRENT"
        });
        return res.status(201).json({
            message: "Student profile created successfully. Waiting for college ID verification.",
            success: true,
            student
        });

    } catch (error) {
        console.error("CREATE STUDENT ERROR:", error);

        return res.status(500).json({
            message: "Failed to create student profile",
            success: false
        });
    }
};


const getStudentProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const student = await Student.findOne({ userId })
            .populate("userId", "name email phone profileImage")
            .populate("collegeId", "name shortName city state");

        if (!student) {
            return res.status(400).json({
                message: "Student profile not found",
                success: false
            })
        }
        return res.status(200).json({
            success: true,
            student
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Failed to fetch student profile",
            success: false
        })
    }
};
const updateStudentProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { course, branch, currentYear, skills, preferredWorkRadius } = req.body;
        const student = await Student.findOne({ userId });
        if (!student) {
            return res.status(400).json({
                message: "Student profile not found",
                success: false
            })
        }
        if (course !== undefined) student.course = course;
        if (branch !== undefined) student.branch = branch;

        if (currentYear !== undefined) {
            if (
                !Number.isInteger(currentYear) || currentYear < 1 || currentYear > 4
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid current year"
                })
            }
            student.currentYear = currentYear;
        }
        if (skills !== undefined) {
            if (!Array.isArray(skills)) {
                return res.status(400).json({
                    success: false,
                    message: "Skills must be an array"
                })
            }
            student.skills = skills;
        }
        if (preferredWorkRadius !== undefined) {
            if (
                typeof preferredWorkRadius !== "number" ||
                preferredWorkRadius < 1 ||
                preferredWorkRadius > 20
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Work radius must be between 1 and 20 km"
                })
            }
            student.preferredWorkRadius = preferredWorkRadius;
        }
        await student.save();

        return res.status(200).json({
            message: "Student profile updated successfully",
            success: true
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update student profile"
        })
    }
}
const checkStudentStatus = async (req, res) => {
    try {
        const student = await Student.findOne({
            userId: req.user.id
        });
        if (!student) {
            return res.status(400).json({
                success: false,
                message: "Student profile not found"
            })
        }
        const isEligible =
            student.verificationStatus === "VERIFIED" &&
            student.enrollmentStatus === "CURRENT";

        return res.status(200).json({
            success: true,
            isEligible,
            verificationStatus: student.verificationStatus,
            enrollmentStatus: student.enrollmentStatus,
            message: isEligible
                ? "You are eligible to apply for jobs"
                : "You are not currently eligible for student jobs",
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to check student eligibility",
        })
    }

}

export { createStudentProfile, getStudentProfile, updateStudentProfile, checkStudentStatus };
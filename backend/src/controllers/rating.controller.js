
import mongoose from "mongoose";

import Rating from "../models/Rating.js";
import Assignment from "../models/Assignment.js";
import Student from "../models/Student.js";
import Provider from "../models/Provider.js";
import Job from "../models/Job.js";


export const createRating = async (req, res) => {
    try {
        const { assignmentId, rating, comment } = req.body;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be an integer between 1 and 5"
            });
        }

        const assignment = await Assignment.findOne({
            _id: assignmentId,
            status: "COMPLETED"
        });

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Completed assignment not found"
            });
        }

        let reviewer;
        let reviewee;
        let reviewerRole;
        let revieweeRole;

        if (req.user.role === "STUDENT") {
            reviewer = await Student.findById(req.student._id);

            const provider = await Provider.findById(
                assignment.providerId
            );

            if (!reviewer || !provider) {
                return res.status(404).json({
                    success: false,
                    message: "Rating participants not found"
                });
            }

            reviewerRole = "STUDENT";
            revieweeRole = "PROVIDER";
            reviewee = await mongoose.model("userModel").findById(
                provider.userId
            );
        } else {
            const provider = await Provider.findOne({
                userId: req.user.id
            });

            if (!provider || provider._id.toString() !== assignment.providerId.toString()) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot rate this assignment"
                });
            }

            reviewerRole = "PROVIDER";
            revieweeRole = "STUDENT";

            reviewer = await mongoose.model("userModel").findById(
                req.user.id
            );

            const student = await Student.findById(
                assignment.studentId
            );

            reviewee = student
                ? await mongoose.model("userModel").findById(student.userId)
                : null;
        }

        if (!reviewer || !reviewee) {
            return res.status(404).json({
                success: false,
                message: "Rating user not found"
            });
        }

        const job = await Job.findById(assignment.jobId);

        const newRating = await Rating.create({
            assignmentId,
            jobId: assignment.jobId,
            reviewerId: reviewer.userId || reviewer._id,
            reviewerRole,
            revieweeId: reviewee._id,
            revieweeRole,
            rating,
            comment: comment || ""
        });

        return res.status(201).json({
            success: true,
            message: "Rating submitted successfully",
            rating: newRating
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already rated this assignment"
            });
        }

        console.error("CREATE RATING ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to submit rating"
        });
    }
};


export const getAssignmentRatings = async (req, res) => {
    try {
        const { assignmentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const assignment = await Assignment.findById(assignmentId);

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        const isStudent =
            req.user.role === "STUDENT" &&
            assignment.studentId.toString() === req.student._id.toString();

        const provider = req.user.role === "PROVIDER"
            ? await Provider.findOne({ userId: req.user.id })
            : null;

        const isProvider =
            provider &&
            assignment.providerId.toString() === provider._id.toString();

        if (!isStudent && !isProvider) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const ratings = await Rating.find({ assignmentId })
            .populate("reviewerId", "username")
            .populate("revieweeId", "username")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: ratings.length,
            ratings
        });

    } catch (error) {
        console.error("GET RATINGS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch ratings"
        });
    }
};

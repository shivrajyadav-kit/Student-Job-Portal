
import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema(
    {
        assignmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Assignment",
            required: true
        },

        jobId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        },

        reviewerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        reviewerRole: {
            type: String,
            enum: ["STUDENT", "PROVIDER"],
            required: true
        },

        revieweeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        revieweeRole: {
            type: String,
            enum: ["STUDENT", "PROVIDER"],
            required: true
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },

        comment: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

ratingSchema.index(
    { assignmentId: 1, reviewerId: 1 },
    { unique: true }
);

ratingSchema.index({ revieweeId: 1, createdAt: -1 });

const Rating = mongoose.model("Rating", ratingSchema);

export default Rating;

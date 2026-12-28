
import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
    {
        providerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Provider",
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true,
            trim: true
        },

        paymentAmount: {
            type: Number,
            required: true,
            min: 0
        },

        paymentType: {
            type: String,
            enum: ["HOURLY", "DAILY", "FIXED"],
            required: true
        },

        location: {
            address: {
                type: String,
                required: true
            },
            city: {
                type: String,
                required: true
            },
            state: {
                type: String,
                required: true
            },
            pincode: {
                type: String,
                required: true
            }
        },

        latitude: {
            type: Number,
            required: true,
            min: -90,
            max: 90
        },

        longitude: {
            type: Number,
            required: true,
            min: -180,
            max: 180
        },

        workDate: {
            type: Date,
            required: true
        },

        startTime: {
            type: String,
            required: true
        },

        endTime: {
            type: String,
            required: true
        },

        requiredStudents: {
            type: Number,
            required: true,
            min: 1
        },

        status: {
            type: String,
            enum: [
                "DRAFT",
                "PUBLISHED",
                "CANCELLED",
                "COMPLETED"
            ],
            default: "DRAFT"
        }
    },
    {
        timestamps: true
    }
);

jobSchema.index({ providerId: 1, status: 1 });
jobSchema.index({ workDate: 1, status: 1 });
jobSchema.index({ latitude: 1, longitude: 1 });

const Job = mongoose.model("Job", jobSchema);

export default Job;

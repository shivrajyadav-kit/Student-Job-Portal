import mongoose from "mongoose";

const providerSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "userModel",
        required: true,
        unique: true
    },
    providerType: {
        type: String,
        enum: ["INDIVIDUAL", "BUSINESS"],
        required: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    businessName: {
        type: String,
        trim: true
    },

    description: {
        type: String,
        trim: true
    },

    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },

    phone: {
        type: String,
        required: true,
        trim: true
    },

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
    },

    documents: [{
        documentType: {
            type: String,
            enum: [
                "AADHAAR",
                "PAN",
                "BUSINESS_LICENSE",
                "GST_CERTIFICATE",
                "OTHER"
            ]
        },
        documentUrl: String
    }],

    verificationStatus: {
        type: String,
        enum: ["PENDING", "VERIFIED", "REJECTED"],
        default: "PENDING"
    },

    rejectionReason: {
        type: String,
        default: null
    },

    isApproved: {
        type: Boolean,
        default: false
    }
},
    {
        timestamps: true
    }

);

const provider = mongoose.model("Provider", providerSchema);
export default provider;
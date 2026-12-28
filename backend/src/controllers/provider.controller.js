import Provider from "../models/Provider.js";
import userModel from "../models/User.js";

const registerProvider = async (req, res) => {
    try {
        const userId = req.user.role === "ADMIN" ? req.body.userId : req.user.id;
        const {
            providerType,
            name,
            businessName,
            description,
            email,
            phone,
            address,
            city,
            state,
            pincode
        } = req.body;

        if (
            !userId ||
            !providerType ||
            !name ||
            !email ||
            !phone ||
            !address ||
            !city ||
            !state ||
            !pincode
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        if (!["INDIVIDUAL", "BUSINESS"].includes(providerType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider type"
            });
        }

        if (providerType === "BUSINESS" && !businessName) {
            return res.status(400).json({
                success: false,
                message: "Business name is required"
            });
        }

        const user = await userModel.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const existingProvider = await Provider.findOne({ userId });

        if (existingProvider) {
            return res.status(409).json({
                success: false,
                message: "Provider profile already exists"
            });
        }

        const provider = await Provider.create({
            userId,
            providerType,
            name,
            businessName,
            description,
            email,
            phone,
            address,
            city,
            state,
            pincode,
            verificationStatus: "PENDING",
            isApproved: false
        });

        user.role = "PROVIDER";
        await user.save();

        return res.status(201).json({
            success: true,
            message: "Provider created successfully. Awaiting verification.",
            provider
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to create provider"
        });
    }
};

const getProviderProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User authentication failed"
            })
        }
        const provider = await Provider.findOne({
            userId: userId
        })
        if (!provider) {
            return res.status(400).json({
                success: false,
                message: "Provider Profile not found"
            })
        }
        return res.status(200).json({
            success: true,
            provider
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch provider profile"
        })
    }
}

const updateProviderProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const allowedFeilds = [
            "providerType",
            "name",
            "businessName",
            "description",
            "email",
            "phone",
            "address",
            "city",
            "state",
            "pincode"
        ];
        const updates = {};
        allowedFeilds.forEach((feild) => {
            if (req.body[feild] !== undefined) {
                updates[feild] = req.body[feild]
            }
        });
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            })
        }
        const provider = await Provider.findOneAndUpdate(
            { userId },
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );
        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found"
            });
        }
        return res.status(200).json({
            success: true,
            message: "Provider profile updated successfully",
            provider
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update provider profile"
        })
    }
}

const sumbitDocuments = async (req, res) => {
    try {
        const userId = req.user.id;
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "Authrization is required"
            })
        }
        const { documents } = req.body;
        if (!Array.isArray(documents) || documents.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide verification documents"
            })
        }
        const allowedTypes = [
            "AADHAAR",
            "PAN",
            "BUSINESS_LICENSE",
            "GST_CERTIFICATE",
            "OTHER"
        ];
        for (const document of documents) {
            if (!allowedTypes.includes(document.documentType) || !document.documentUrl) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid document details"
                });
            }
        }
        const provider = await Provider.findOne({ userId: userId });
        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found"
            })
        }
        if (provider.verificationStatus === "VERIFIED") {
            return res.status(400).json({
                success: false,
                message: "Provider is already verified"
            });
        }
        provider.documents = documents;
        provider.verificationStatus = "PENDING",
            provider.rejectionReason = null;
        provider.isApproved = false;

        await provider.save();

        return res.status(200).json({
            success: true,
            message: "Documents submitted successfully. Awaiting admin verification.",
            provider
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to submit documents"
        })
    }
}

const getPendingProviders = async (req, res) => {
    try {
        const providers = await Provider.find({
            verificationStatus: "PENDING",
        }).populate("userId", "name, email, role");

        return res.status(200).json({
            success: true,
            count: providers.length,
            providers
        })
    } catch (error) {
        console.error("Get Pending Providers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch pending providers"

        })
    }
}

const approveProvider = async (req, res) => {
    try {
        const { id } = req.params;
        const provider = await Provider.findById(id);
        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider not found"
            });
        }
        if (provider.verificationStatus !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending providers can be approved"
            });
        }
        provider.verificationStatus = "VERIFIED",
            provider.isApproved = true,
            provider.rejectionReason = null

        await provider.save();

        return res.status(200).json({
            success: true,
            message: "Provider verified successfully",
            provider
        })

    } catch (error) {
        console.error(error);
        return res.status(500).json({

        })
    }
}

const rejectProvider = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;
        if (!reason || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required"
            });
        };
        const provider = await Provider.findById(id);
        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider not found"
            });
        }
        if (provider.verificationStatus !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending providers can be rejected"
            })
        }
        provider.verificationStatus = "REJECTED";
        provider.isApproved = false;
        provider.rejectionReason = reason.trim();

        await provider.save();

        return res.status(200).json({
            success: true,
            message: "Provider rejected successfully",
            provider
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to reject provider"
        })
    }
}

export {
    registerProvider,
    getProviderProfile,
    updateProviderProfile,
    sumbitDocuments,
    getPendingProviders,
    approveProvider,
    rejectProvider
}
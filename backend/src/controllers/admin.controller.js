
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import crypto from "node:crypto";

import User from "../models/User.js";
import Provider from "../models/Provider.js";


const createProviderAccount = async (req, res) => {
    let createdUser = null;

    try {
        const {
            username,
            email,
            phone,
            providerType,
            name,
            businessName,
            description,
            address,
            city,
            state,
            pincode
        } = req.body;

        if (
            !username || !email || !phone ||
            !providerType || !name ||
            !address || !city || !state || !pincode
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!["INDIVIDUAL", "BUSINESS"].includes(providerType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider type"
            });
        }

        if (providerType === "BUSINESS" && !businessName?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Business name is required"
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const temporaryPassword = crypto.randomBytes(32).toString("hex");

        const hashedPassword = await bcrypt.hash(
            temporaryPassword,
            12
        );

        // Create provider user account
        createdUser = await User.create({
            username: username.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            password: hashedPassword,
            role: "PROVIDER"
        });

        // Create provider profile
        const provider = await Provider.create({
            userId: createdUser._id,
            providerType,
            name: name.trim(),
            businessName,
            description,
            email: normalizedEmail,
            phone: phone.trim(),
            address,
            city,
            state,
            pincode,
            verificationStatus: "PENDING",
            isApproved: false
        });

        return res.status(201).json({
            success: true,
            message: "Provider account created successfully",
            provider: {
                id: provider._id,
                userId: createdUser._id,
                username: createdUser.username,
                email: createdUser.email,
                providerType: provider.providerType,
                verificationStatus: provider.verificationStatus
            }
        });

    } catch (error) {
        console.error("Create Provider Error:", error);

        // Roll back User if Provider creation fails
        if (createdUser) {
            try {
                await User.findByIdAndDelete(createdUser._id);
            } catch (rollbackError) {
                console.error("User rollback failed:", rollbackError);
            }
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create provider account"
        });
    }
};


const getAllProviders = async (req, res) => {
    try {
        const providers = await Provider.find()
            .populate("userId", "username email phone role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: providers.length,
            providers
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch providers"
        });
    }
};


export {
    createProviderAccount,
    getAllProviders
};

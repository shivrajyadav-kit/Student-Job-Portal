import userModel from "../models/User.js";
import crypto from "node:crypto";
import bcrypt from "bcrypt";
import jwt from 'jsonwebtoken';
import redisClient from "../utils/redisConfig.js";
import nodemailer from "nodemailer";
const singnUp = async (req, res) => {
    try {
        const { username, email, password, phone } = req.body;
        const role = req.body.role || "STUDENT";
        if (!username || !email || !password || !phone) {
            return res.status(400).json({
                message: "All feilds are required",
                success: false
            })
        }
        if (!["STUDENT", "PROVIDER"].includes(role)) {
            return res.status(400).json({
                message: "Role must be STUDENT or PROVIDER",
                success: false
            });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const existsUser = await userModel.findOne({ email: normalizedEmail })
        if (existsUser) {
            return res.status(400).json({
                message: "User is already exits with this username",
                success: false
            })
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await userModel.create({
            username: username,
            email: normalizedEmail,
            password: hashedPassword,
            phone: phone,
            role
        })
        return res.status(201).json({
            id: newUser._id,
            message: "User registered successfully",
            success: true
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Internal Server error",
            success: false
        })
    }
}

const singnIn = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                message: "All feilds are required",
                success: false
            })
        }
        const userExist = await userModel.findOne({ email });
        if (!userExist) {
            return res.status(400).json({
                message: "Incorrect Corredentials",
                success: false
            })
        }
        const isValidPassword = await bcrypt.compare(password, userExist.password);
        if (!isValidPassword) {
            return res.status(403).json({ message: "Incorrect Password" })
        }

        const token = jwt.sign({
            userId: userExist._id,
            role: userExist.role,
        }, process.env.JWT_AUTH_SECRET,
            {
                expiresIn: "1d"
            }
        );
        await redisClient.set(
            `token:${token}`,
            JSON.stringify({
                userId: userExist._id,
                role: userExist.role
            }), {
            EX: 86400
        }
        )

        res.cookie("token",
            token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        }
        )
        res.status(200).json({
            message: "LoggedIn Successfully",
            token: token,
            user: {
                id: userExist._id,
                username: userExist.username,
                email: userExist.email,
                phone: userExist.phone,
                role: userExist.role,
            }
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Internal Server error",
            success: false
        })
    }
}

const logout = async (req, res) => {
    try {
        const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(400).json({
                message: "You are already logged out",
                success: false
            })
        }
        await redisClient.del(`token:${token}`);
        res.clearCookie("token", {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        })
        return res.status(200).json({
            message: "Logged out succesfully"
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Logout Failed"
        })

    }
}

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({
                message: "Email is required",
                success: false
            })
        }
        const user = await userModel.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return res.status(200).json({
                message: "If the account exists, an OTP will be sent",
                success: true
            })
        }
        const otp = crypto.randomInt(100000, 1000000).toString();
        const otpHash = crypto
            .createHmac("sha256", process.env.OTP_SECRET)
            .update(String(otp).trim())
            .digest("hex");

        const otpKey = `password-reset:otp:${user._id}`;

        await redisClient.set(otpKey, otpHash, { EX: 300 });
        await redisClient.del(`password-reset:attempts: ${user._id}`);

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: "Password Reset OTP",
            text: `Your password reset OTP is ${otp}. It expires in 5 minutes. Do not share it with anyone.`
        })

        return res.status(200).json({
            message: "If the account exists, an OTP will be sent",
            success: true
        })

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Server Internal error",
            success: false
        })
    }
}

const verifyOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) {
            return res.status(400).json({
                message: "Email and otp are required",
                success: false
            })
        }
        const user = await userModel.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return res.status(400).json({
                message: "Invalid OTP",
                success: false
            })
        }
        const storedOtp = await redisClient.get(`password-reset:otp:${user._id}`);

        const enteredOtpHash = crypto
            .createHmac("sha256", process.env.OTP_SECRET)
            .update(String(otp).trim())
            .digest("hex");
        if (!storedOtp || storedOtp !== enteredOtpHash) {
            return res.status(400).json({
                message: "Invalid or expired OTP",
                success: false
            })
        }

        await redisClient.del(`password-reset:otp:${user._id}`);

        const resetToken = crypto.randomBytes(32).toString("hex");

        await redisClient.set(
            `reset-token:${resetToken}`,
            user._id.toString(),
            { EX: 600 }
        );
        return res.status(200).json({
            message: "OTP verfied successfully",
            success: true,
            resetToken
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "OTP verification failed"
        })
    }
}
const resetPassword = async (req, res) => {
    try {
        const { resetToken, newPassword, confirmPassword } = req.body;
        if (!resetToken || !newPassword || !confirmPassword) {
            return res.status(400).json({
                message: "All feilds are required",
                success: false
            })
        }
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "Password do not match",
                success: false
            })
        }
        if (newPassword.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters",
                success: false
            })
        }
        const userId = await redisClient.get(`reset-token:${resetToken}`);
        if (!userId) {
            return res.status(400).json({
                message: "Invalid or expired reset token",
                success: false
            })
        }
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(400).json({
                message: "User not found",
                success: false
            })
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        user.password = hashedPassword;
        await user.save();

        await redisClient.del(`reset-token:${resetToken}`);

        return res.status(200).json({
            message: "Password reset successfully. Please login again.",
            success: true
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Password reset failed",
            success: false
        })
    }
}

export { singnIn, singnUp, logout, forgotPassword, verifyOtp, resetPassword }
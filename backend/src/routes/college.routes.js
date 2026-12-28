import express from "express";
import College from "../models/College.js";

const router = express.Router();

router.get("/colleges", async (req, res) => {
    try {
        const colleges = await College.find({ isVerified: true })
            .select("name shortName city state")
            .sort({ name: 1 });

        return res.status(200).json({
            success: true,
            count: colleges.length,
            colleges
        });
    } catch (error) {
        console.error("GET COLLEGES ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch verified colleges"
        });
    }
});

export default router;

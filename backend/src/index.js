
import express from "express";
import "dotenv/config";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.js";

import router from "./routes/auth.routes.js";
import studentsRouter from "./routes/student.routes.js";
import providerRouter from "./routes/provider.routes.js";
import jobRouter from "./routes/job.routes.js";
import adminRouter from "./routes/admin.routes.js";
import applicationRouter from "./routes/application.routes.js";

import assignmentRouter from "./routes/assignment.routes.js";
import attendanceRouter from "./routes/attendance.routes.js";
import paymentRouter from "./routes/payment.routes.js";
import ratingRouter from "./routes/rating.routes.js";
import notificationRouter from "./routes/notification.routes.js";
import disputeRouter from "./routes/dispute.routes.js";
import collegeRouter from "./routes/college.routes.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

const allowedOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }
    next();
});

// Existing routes
app.use("/api/v1", router);
app.use("/api/v1", studentsRouter);
app.use("/api/v1", providerRouter);
app.use("/api/v1", jobRouter);
app.use("/api/v1", adminRouter);
app.use("/api/v1", applicationRouter);

// New routes
app.use("/api/v1", assignmentRouter);
app.use("/api/v1", attendanceRouter);
app.use("/api/v1", paymentRouter);
app.use("/api/v1", ratingRouter);
app.use("/api/v1", notificationRouter);
app.use("/api/v1", disputeRouter);
app.use("/api/v1", collegeRouter);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Student Job Marketplace API is running"
    });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("SERVER START ERROR:", error);
        process.exit(1);
    }
};

startServer();

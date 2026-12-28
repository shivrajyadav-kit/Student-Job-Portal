
import express from "express";

import { protect } from "../middleware/auth.js";

import {
    getMyNotifications,
    markNotificationRead,
    markAllNotificationsRead
} from "../controllers/notification.controller.js";

const router = express.Router();

router.get(
    "/notifications/my",
    protect,
    getMyNotifications
);

router.patch(
    "/notifications/:notificationId/read",
    protect,
    markNotificationRead
);

router.patch(
    "/notifications/read-all",
    protect,
    markAllNotificationsRead
);

export default router;

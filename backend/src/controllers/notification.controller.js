
import mongoose from "mongoose";
import Notification from "../models/Notification.js";


export const getMyNotifications = async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(
            50,
            Math.max(1, Number(req.query.limit) || 20)
        );

        const filter = { userId: req.user.id };

        if (req.query.unread === "true") {
            filter.isRead = false;
        }

        const [notifications, total, unreadCount] = await Promise.all([
            Notification.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Notification.countDocuments(filter),

            Notification.countDocuments({
                userId: req.user.id,
                isRead: false
            })
        ]);

        return res.status(200).json({
            success: true,
            count: notifications.length,
            total,
            unreadCount,
            page,
            notifications
        });

    } catch (error) {
        console.error("NOTIFICATION ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch notifications"
        });
    }
};


export const markNotificationRead = async (req, res) => {
    try {
        const { notificationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID"
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: notificationId,
                userId: req.user.id
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read",
            notification
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to update notification"
        });
    }
};


export const markAllNotificationsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            {
                userId: req.user.id,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read"
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to update notifications"
        });
    }
};

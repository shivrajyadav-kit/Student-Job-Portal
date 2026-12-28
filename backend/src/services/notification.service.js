
import Notification from "../models/Notification.js";

export const createNotification = async ({
    userId,
    title,
    message,
    type = "GENERAL",
    referenceId = null
}) => {
    return Notification.create({
        userId,
        title,
        message,
        type,
        referenceId
    });
};

export const createBulkNotifications = async (notifications) => {
    if (!notifications.length) {
        return [];
    }

    return Notification.insertMany(notifications);
};

export default {
    createNotification,
    createBulkNotifications
};

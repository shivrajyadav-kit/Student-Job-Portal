import Provider from "../models/Provider.js";

export const requireApprovedProvider = async (
    req,
    res,
    next
) => {
    try {
        const provider = await Provider.findOne({
            userId: req.user.id
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found"
            });
        }

        if (
            provider.verificationStatus !== "VERIFIED" ||
            provider.isApproved !== true
        ) {
            return res.status(403).json({
                success: false,
                message: "Your provider account is not approved yet"
            });
        }

        req.provider = provider;

        next();

    } catch (error) {
        console.error("Provider Approval Error:", error);

        return res.status(500).json({
            success: false,
            message: "Provider verification check failed"
        });
    }
};
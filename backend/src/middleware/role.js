export const authrizeRoles = (...roles) => {
    return (req, res, next) => {

        console.log("Logged-in User:", req.user);
        console.log("User Role:", req.user?.role);
        console.log("Allowed Roles:", roles);

        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this resource"
            });
        }

        next();
    }
}
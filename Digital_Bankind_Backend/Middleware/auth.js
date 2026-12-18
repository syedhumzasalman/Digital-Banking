import jwt from "jsonwebtoken";
import UserModel from "../Models/userSchema.js";

// Verifies the JWT and loads the user. Every protected route uses this.
export const authenticate = async (req, res, next) => {
    try {
        const header = req.headers.authorization || "";
        const [scheme, token] = header.split(" ");

        if (scheme !== "Bearer" || !token) {
            return res.status(401).json({ message: "Authentication token missing", status: false });
        }

        let payload;
        try {
            payload = jwt.verify(token, process.env.JWT_KEY);
        } catch {
            return res.status(401).json({ message: "Invalid or expired token", status: false });
        }

        const user = await UserModel.findById(payload._id).select("-password").lean();
        if (!user) {
            return res.status(401).json({ message: "User no longer exists", status: false });
        }

        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
};

// Allows the request only for the listed roles. Use after authenticate.
export const authorize = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({
            message: "You do not have permission to perform this action",
            status: false,
        });
    }
    next();
};

export const customerOnly = [authenticate, authorize("customer")];
export const officerOnly = [authenticate, authorize("bank_officer")];
export const adminOnly = [authenticate, authorize("sbp_admin")];

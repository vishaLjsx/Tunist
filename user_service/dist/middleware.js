import jwt from "jsonwebtoken";
import { User } from "./model.js";
import { JWT_SECRET } from "./config.js";
/** Reads the JWT from the `token` header or an `Authorization: Bearer <jwt>` header. */
export const extractToken = (req) => {
    const raw = req.headers.token;
    if (typeof raw === "string" && raw.trim())
        return raw.trim();
    const auth = req.headers.authorization;
    if (typeof auth === "string") {
        const [scheme, value] = auth.split(" ");
        if (scheme?.toLowerCase() === "bearer" && value)
            return value.trim();
    }
    return null;
};
export const isAuth = async (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        res.status(401).json({ message: "Please login to continue" });
        return;
    }
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (!decoded?._id) {
            res.status(401).json({ message: "Invalid token" });
            return;
        }
        const user = await User.findById(decoded._id).select("-password");
        if (!user) {
            res.status(401).json({ message: "User no longer exists" });
            return;
        }
        req.user = user;
        next();
    }
    catch {
        res.status(401).json({ message: "Session expired, please login again" });
    }
};

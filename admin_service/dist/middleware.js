import axios from "axios";
import multer from "multer";
import dotenv from "dotenv";
dotenv.config();
export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
// The user service owns the JWT secret; this service asks it who the token belongs to.
const USER_SERVICE_URL = (process.env.USER_URL || "https://tunist-user-service.onrender.com").replace(/\/$/, "");
const extractToken = (req) => {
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
        // Generous timeout: on the free tier the user service may need ~50s to wake up.
        const { data } = await axios.get(`${USER_SERVICE_URL}/api/v1/user/me`, {
            headers: { token },
            timeout: 60000,
        });
        const user = (data?.user ?? data);
        if (!user?._id) {
            res.status(401).json({ message: "Invalid session, please login again" });
            return;
        }
        req.user = user;
        next();
    }
    catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
            res.status(401).json({ message: "Session expired, please login again" });
            return;
        }
        console.error("User service unreachable:", err.message);
        res.status(503).json({ message: "Authentication service unavailable, please retry shortly" });
    }
};
export const isAdmin = (req, res, next) => {
    if (req.user?.role !== "admin") {
        res.status(403).json({ message: "Admin privileges required" });
        return;
    }
    next();
};
const MB = 1024 * 1024;
const makeUploader = (kind, maxMb) => multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * MB, files: 1 },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype.startsWith(`${kind}/`)) {
            cb(null, true);
        }
        else {
            cb(new HttpError(400, `Please upload a valid ${kind} file`));
        }
    },
}).single("file");
export const uploadImage = makeUploader("image", 10);
export const uploadAudio = makeUploader("audio", 40);

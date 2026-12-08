import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { IUser, User } from "./model.js";
import { JWT_SECRET } from "./config.js";

export interface AuthenticatedRequest extends Request {
  user?: IUser | null;
}

/** Reads the JWT from the `token` header or an `Authorization: Bearer <jwt>` header. */
export const extractToken = (req: Request): string | null => {
  const raw = req.headers.token;
  if (typeof raw === "string" && raw.trim()) return raw.trim();

  const auth = req.headers.authorization;
  if (typeof auth === "string") {
    const [scheme, value] = auth.split(" ");
    if (scheme?.toLowerCase() === "bearer" && value) return value.trim();
  }
  return null;
};

export const isAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ message: "Please login to continue" });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    if (!decoded?._id) {
      res.status(401).json({ message: "Invalid token" });
      return;
    }

    const user = await User.findById(decoded._id).select("-password");
    if (!user) {
      res.status(401).json({ message: "User no longer exists" });
      return;
    }

    (req as AuthenticatedRequest).user = user;
    next();
  } catch {
    res.status(401).json({ message: "Session expired, please login again" });
  }
};

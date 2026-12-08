import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: string;
  /** IDs (as strings) of songs the user has liked. */
  playlist: string[];
  createdAt: Date;
  updatedAt: Date;
}

const schema: Schema<IUser> = new mongoose.Schema(
  {
    // Length/format rules live in the controller so older documents never fail re-validation on save.
    name: { type: String, required: true, trim: true },
    // New accounts are stored lowercase; older ones may be mixed-case, so lookups are case-insensitive.
    email: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, default: "user" },
    playlist: [{ type: String }],
  },
  {
    timestamps: true,
    toJSON: {
      // Never leak the password hash or internal fields to clients.
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model<IUser>("User", schema);

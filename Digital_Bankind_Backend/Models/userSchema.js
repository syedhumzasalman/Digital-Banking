import mongoose from "mongoose";
import { ROLES } from "../Utilities/constants.js";

const userSchema = new mongoose.Schema(
    {
        fullname: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            maxlength: [100, "Name is too long"],
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: [true, "Password is required"],
        },
        role: {
            type: String,
            enum: ROLES,
            default: "customer",
        },
        bankId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "bank",
        },
        isVerify: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

const UserModel = mongoose.model("user", userSchema);

export default UserModel;

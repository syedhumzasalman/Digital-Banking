import mongoose from "mongoose";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

export const isValidObjectId = (v) => typeof v === "string" && mongoose.isValidObjectId(v);

export const badRequest = (res, message) => res.status(400).json({ message, status: false, data: null });

// Escapes user input before using it inside a RegExp (search boxes).
export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

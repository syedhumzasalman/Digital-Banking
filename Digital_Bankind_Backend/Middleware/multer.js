import multer from "multer";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

export const UPLOAD_DIR = path.resolve("uploads");

const ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
};

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const MAX_FILES = 5;

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
        cb(null, UPLOAD_DIR);
    },
    // Never trust the original file name: it can contain paths or scripts.
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${randomUUID()}${ALLOWED_TYPES[file.mimetype]}`);
    },
});

const fileFilter = (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    const err = new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname);
    err.message = "Only JPG, PNG, WEBP images and PDF files are allowed";
    cb(err);
};

export const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
});

// Accepts files sent as "uploadedEvidence" (current frontend) or "files".
export const evidenceUpload = upload.fields([
    { name: "uploadedEvidence", maxCount: MAX_FILES },
    { name: "files", maxCount: MAX_FILES },
]);

import fs from "fs/promises";
import path from "path";
import { cloudinaryUploader, deleteFromCloudinary, isCloudinaryConfigured } from "../Config/cloudinary.js";

// Collects the files multer accepted, whichever field name they came in.
export const getUploadedFiles = (req) => {
    if (!req.files) return [];
    if (Array.isArray(req.files)) return req.files;
    return Object.values(req.files).flat();
};

const removeLocal = (files) =>
    Promise.all(files.map((f) => fs.unlink(f.path).catch(() => { })));

// Stores the evidence on Cloudinary when it is configured, otherwise keeps it in ./uploads
// (served by Express at /uploads). Returns the objects saved on the complaint.
export const storeEvidence = async (req, files) => {
    if (!files.length) return [];

    if (!isCloudinaryConfigured()) {
        const base = process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;
        return files.map((f) => ({
            url: `${base}/uploads/${path.basename(f.path)}`,
            public_id: null,
            name: f.originalname,
            mimetype: f.mimetype,
        }));
    }

    const stored = [];
    try {
        for (const file of files) {
            const uploaded = await cloudinaryUploader.upload(file.path, {
                folder: "digital-banking/evidence",
                resource_type: "auto",
            });
            stored.push({
                url: uploaded.secure_url,
                public_id: uploaded.public_id,
                name: file.originalname,
                mimetype: file.mimetype,
            });
        }
        return stored;
    } catch (error) {
        await discardEvidence(stored);
        throw error;
    } finally {
        await removeLocal(files);
    }
};

// Cleans up evidence that was stored but whose complaint could not be saved.
export const discardEvidence = async (evidence) => {
    for (const item of evidence) {
        try {
            if (item.public_id) await deleteFromCloudinary(item.public_id);
            else if (item.url?.includes("/uploads/")) {
                await fs.unlink(path.resolve("uploads", path.basename(item.url))).catch(() => { });
            }
        } catch (err) {
            console.error("Failed to delete evidence:", err.message);
        }
    }
};

export { removeLocal };

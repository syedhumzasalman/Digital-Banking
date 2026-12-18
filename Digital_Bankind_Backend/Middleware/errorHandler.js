import multer from "multer";

export const notFound = (req, res) => {
    res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found`, status: false });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        const message =
            err.code === "LIMIT_FILE_SIZE" ? "Each file must be 5 MB or smaller"
                : err.code === "LIMIT_FILE_COUNT" ? "You can upload at most 5 files"
                    : err.message;
        return res.status(400).json({ message, status: false });
    }

    if (err.name === "ValidationError") {
        const first = Object.values(err.errors)[0];
        return res.status(400).json({ message: first?.message || "Invalid data", status: false });
    }

    if (err.name === "CastError") {
        return res.status(400).json({ message: `Invalid ${err.path}`, status: false });
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Malformed JSON body", status: false });
    }

    console.error(err);
    res.status(500).json({ message: "Internal server error", status: false });
};

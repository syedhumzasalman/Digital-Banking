import express from "express"
import dotenv from "dotenv"
import cors from "cors";
import MongooseConfig from "./Config/MongooseConfig.js"
import { cloudinaryConfig } from "./Config/cloudinary.js"
import authRoute from "./routes/auth.js"
import bankRoute from "./routes/bank.js"
import complaintRoute from "./routes/complaint.js"
import analyticsRoute from "./routes/analytics.js"
import { UPLOAD_DIR } from "./Middleware/multer.js"
import { errorHandler, notFound } from "./Middleware/errorHandler.js"
dotenv.config()

for (const key of ["MONGODB_KEY", "JWT_KEY"]) {
    if (!process.env[key]) {
        console.error(`Missing ${key} in .env (see .env.example)`);
        process.exit(1);
    }
}

const app = express()
const PORT = process.env.PORT || 5000

// CLIENT_URL can hold one or more comma separated origins, e.g. http://localhost:5173,https://my-app.vercel.app
const allowedOrigins = process.env.CLIENT_URL?.split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors(allowedOrigins?.length ? { origin: allowedOrigins } : {}));

app.use(express.json({ limit: "100kb" }))
app.use(express.urlencoded({ extended: true, limit: "100kb" }))

MongooseConfig()
cloudinaryConfig()

app.get("/", (req, res) => res.json({ message: "Digital Banking API is running", status: true }))

// Local evidence files (only used when Cloudinary is not configured)
app.use("/uploads", express.static(UPLOAD_DIR, { dotfiles: "deny", index: false }))

app.use("/api/auth", authRoute)
app.use("/api/bank", bankRoute)
app.use("/api/complaint", complaintRoute);
app.use("/api/analytics", analyticsRoute);

app.use(notFound)
app.use(errorHandler)

app.listen(PORT, () => console.log(`server Running on ${PORT}`))

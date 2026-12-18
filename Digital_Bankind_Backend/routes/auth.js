import express from "express"
import { LoginController, MeController, resetOtpController, SignupController, verifyOtpController } from "../controllers/auth.js"
import { authenticate } from "../Middleware/auth.js"

const authRoute = express.Router()

authRoute.post("/signup", SignupController)
authRoute.post("/login", LoginController)
authRoute.post("/verify-otp", verifyOtpController)
authRoute.post("/reset-otp", resetOtpController)
authRoute.get("/me", authenticate, MeController)

export default authRoute

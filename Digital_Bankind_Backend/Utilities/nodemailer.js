import nodemailer from "nodemailer"
import { emailTemplate } from "./emailtemp.js";
import dotenv from "dotenv"
dotenv.config()

// Sends the OTP email. Never throws: a failed email must not crash the server.
// Without EMAIL / APP_PASS in .env (local development) the OTP is printed to the console instead.
export const sentEmail = async ({ email, name, otp }) => {
    if (!process.env.EMAIL || !process.env.APP_PASS) {
        console.log(`[DEV] Email not configured. OTP for ${email}: ${otp}`);
        return false;
    }

    try {
        const transporter = nodemailer.createTransport({
            service: "Gmail",
            host: "smtp.gmail.com",
            port: 465,
            secure: true,
            auth: {
                user: process.env.EMAIL,
                pass: process.env.APP_PASS,
            },
        });

        await transporter.sendMail({
            from: process.env.EMAIL,
            to: email,
            subject: "Please Verify your Account",
            html: emailTemplate({ otp, name }),
        });
        return true;
    } catch (error) {
        console.error("Email Error:", error.message);
        return false;
    }
}

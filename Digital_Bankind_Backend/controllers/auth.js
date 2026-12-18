import bcryptjs from "bcryptjs"
import jwt from "jsonwebtoken";
import { randomInt } from "crypto";
import UserModel from "../Models/userSchema.js"
import BankModel from "../Models/bankSchema.js";
import OTPModel from "../Models/otpSchema.js";
import { sentEmail } from "../Utilities/nodemailer.js";
import { EMAIL_REGEX, badRequest, isNonEmptyString, isValidObjectId } from "../Utilities/validation.js";

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

const generateOtp = () => String(randomInt(100000, 1000000));

const signToken = (user) =>
  jwt.sign({ _id: user._id, role: user.role }, process.env.JWT_KEY, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

const issueOtp = async (user) => {
  const otp = generateOtp();
  await OTPModel.create({ otp, email: user.email });
  await sentEmail({ email: user.email, name: user.fullname, otp });
};

// Public signup is for customers only. Bank officers and SBP admins are created by the seed script.
export const SignupController = async (request, response) => {
  const { fullname, email, password, bankId } = request.body || {};

  if (!isNonEmptyString(fullname) || !isNonEmptyString(email) || !isNonEmptyString(password) || !bankId) {
    return badRequest(response, "Full name, email, password and bank are required");
  }
  if (!EMAIL_REGEX.test(email)) return badRequest(response, "Invalid email format");
  if (password.length < 6) return badRequest(response, "Password must be at least 6 characters long");
  if (!isValidObjectId(bankId) || !(await BankModel.exists({ _id: bankId }))) {
    return badRequest(response, "Please select a valid bank");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await UserModel.exists({ email: normalizedEmail })) {
    return response.status(409).json({ message: "Email Address Already Exist", status: false, data: null });
  }

  const user = await UserModel.create({
    fullname: fullname.trim(),
    email: normalizedEmail,
    password: await bcryptjs.hash(password, 10),
    bankId,
    role: "customer", // never taken from the request body
  });

  await issueOtp(user);

  response.status(201).json({ message: "User Created Successfully", status: true, data: null });
}

export const LoginController = async (request, response) => {
  const { email, password } = request.body || {};

  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    return badRequest(response, "Email and password are required");
  }

  const user = await UserModel.findOne({ email: email.trim().toLowerCase() }).lean();
  if (!user || !(await bcryptjs.compare(password, user.password))) {
    return response.status(401).json({ message: "Invalid email or password!", status: false });
  }

  if (!user.isVerify) {
    return response.status(403).json({
      message: "Please verify your email before logging in",
      code: "EMAIL_NOT_VERIFIED",
      status: false,
      data: { email: user.email },
    });
  }

  delete user.password;

  return response.status(200).json({
    message: "user successfully login!",
    status: true,
    data: user,
    token: signToken(user),
  });
}

export const verifyOtpController = async (request, response) => {
  const { email, otp } = request.body || {};

  if (!isNonEmptyString(email) || !isNonEmptyString(otp)) {
    return badRequest(response, "Email and OTP are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const latest = await OTPModel.findOne({ email: normalizedEmail, isUsed: false }).sort({ createdAt: -1 });

  if (!latest || latest.otp !== otp.trim()) return badRequest(response, "Invalid OTP");
  if (Date.now() - latest.createdAt.getTime() > OTP_TTL_MS) {
    return badRequest(response, "OTP has expired, please request a new one");
  }

  await OTPModel.updateMany({ email: normalizedEmail }, { isUsed: true });
  await UserModel.findOneAndUpdate({ email: normalizedEmail }, { isVerify: true });

  response.status(200).json({ message: "OTP Verify Successfully", status: true, data: null });
}

export const resetOtpController = async (request, response) => {
  const { email } = request.body || {};

  if (!isNonEmptyString(email)) return badRequest(response, "Email is required");

  const user = await UserModel.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    return response.status(404).json({ message: "User Not Found", status: false, data: null });
  }
  if (user.isVerify) return badRequest(response, "Account is already verified");

  await issueOtp(user);

  response.status(200).json({ message: "OTP Resent Successfully", status: true, data: null });
}

// Returns the logged-in user (used by the frontend to refresh the profile).
export const MeController = async (request, response) => {
  const user = await UserModel.findById(request.user._id)
    .select("-password")
    .populate("bankId", "bankName bankCode")
    .lean();
  response.status(200).json({ message: "User fetched", status: true, data: user });
}

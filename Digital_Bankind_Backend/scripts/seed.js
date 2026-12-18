// Creates banks, one SBP admin and one bank officer per bank.
//   npm run seed          -> banks + staff accounts
//   npm run seed:demo     -> also demo customers and sample complaints for the dashboards
// Safe to run more than once: existing banks and users are kept.
import mongoose from "mongoose";
import bcryptjs from "bcryptjs";
import dotenv from "dotenv";
import BankModel from "../Models/bankSchema.js";
import UserModel from "../Models/userSchema.js";
import ComplaintModel from "../Models/complaintSchema.js";
import ComplaintLogModel from "../Models/complaintLogSchema.js";
import { CATEGORIES, PRIORITIES } from "../Utilities/constants.js";
dotenv.config();

const PASSWORD = process.env.SEED_PASSWORD || "Password@123";
const WITH_DEMO = process.argv.includes("--demo");

const BANKS = [
    { bankName: "Habib Bank Limited", bankCode: "HBL" },
    { bankName: "United Bank Limited", bankCode: "UBL" },
    { bankName: "MCB Bank", bankCode: "MCB" },
    { bankName: "Meezan Bank", bankCode: "MEEZAN" },
    { bankName: "Allied Bank", bankCode: "ABL" },
    { bankName: "Bank Alfalah", bankCode: "BAFL" },
];

const SAMPLE_TEXT = {
    ATM: "ATM deducted Rs. 20,000 from my account but cash was not dispensed at the branch machine.",
    "Online Banking": "Unable to make an IBFT transfer from the mobile app, it keeps showing a timeout error.",
    "Card Fraud": "I received SMS alerts for card transactions I did not make, someone used my debit card online.",
    KYC: "My CNIC expired and the bank blocked my account, KYC update request is still pending for weeks.",
    Other: "The branch staff was not helpful and my cheque book request has been delayed for a month.",
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const upsertUser = async (data) => {
    const existing = await UserModel.findOne({ email: data.email });
    if (existing) return { user: existing, created: false };
    const user = await UserModel.create({ ...data, password: await bcryptjs.hash(PASSWORD, 10), isVerify: true });
    return { user, created: true };
};

const run = async () => {
    await mongoose.connect(process.env.MONGODB_KEY);
    console.log("Connected to MongoDB");

    const banks = [];
    for (const b of BANKS) {
        const bank = await BankModel.findOneAndUpdate({ bankCode: b.bankCode }, { $setOnInsert: b }, { upsert: true, new: true });
        banks.push(bank);
    }
    console.log(`Banks ready: ${banks.map((b) => b.bankCode).join(", ")}`);

    const accounts = [];
    const admin = await upsertUser({ fullname: "SBP Admin", email: "admin@sbp.gov.pk", role: "sbp_admin" });
    accounts.push(["sbp_admin", admin.user.email, admin.created]);

    const officers = {};
    for (const bank of banks) {
        const code = bank.bankCode.toLowerCase();
        const { user, created } = await upsertUser({
            fullname: `${bank.bankCode} Officer`,
            email: `officer.${code}@bank.pk`,
            role: "bank_officer",
            bankId: bank._id,
        });
        officers[bank._id] = user;
        accounts.push(["bank_officer", user.email, created]);
    }

    if (WITH_DEMO) {
        const customers = [];
        for (const bank of banks) {
            const code = bank.bankCode.toLowerCase();
            const { user, created } = await upsertUser({
                fullname: `Demo Customer ${bank.bankCode}`,
                email: `customer.${code}@demo.pk`,
                role: "customer",
                bankId: bank._id,
            });
            customers.push(user);
            accounts.push(["customer", user.email, created]);
        }

        const existingDemo = await ComplaintModel.countDocuments({ createdBy: { $in: customers.map((c) => c._id) } });
        if (existingDemo === 0) {
            const now = Date.now();
            for (let i = 0; i < 60; i++) {
                const customer = pick(customers);
                const officer = officers[customer.bankId];
                const isFraud = Math.random() < 0.4;
                const category = isFraud ? pick(["Card Fraud", "Online Banking", "ATM"]) : pick(CATEGORIES.filter((c) => c !== "Card Fraud"));
                const status = pick(["pending", "inProgress", "resolved", "resolved"]);
                const createdAt = new Date(now - Math.floor(Math.random() * 170) * 864e5);

                const complaint = new ComplaintModel({
                    complaintType: isFraud ? "Fraud" : "Complaint",
                    category,
                    description: SAMPLE_TEXT[category],
                    priority: isFraud ? pick(["high", "high", "medium"]) : pick(PRIORITIES),
                    status,
                    createdBy: customer._id,
                    bankId: customer.bankId,
                    assignedTo: officer._id,
                    resolvedAt: status === "resolved" ? new Date(createdAt.getTime() + (1 + Math.random() * 6) * 864e5) : undefined,
                });
                complaint.createdAt = createdAt;
                await complaint.save({ timestamps: false });
                await ComplaintModel.updateOne({ _id: complaint._id }, { $set: { createdAt, updatedAt: createdAt } }, { timestamps: false });

                await ComplaintLogModel.create({ complaint: complaint._id, author: customer._id, authorRole: "customer", action: "created", toStatus: "pending" });
                if (status !== "pending") {
                    await ComplaintLogModel.create({
                        complaint: complaint._id, author: officer._id, authorRole: "bank_officer", action: "status_change",
                        fromStatus: "pending", toStatus: status,
                        note: status === "resolved" ? "Issue verified and amount reversed to the customer's account." : "Investigation started with the card/ATM team.",
                    });
                }
            }
            console.log("Created 60 demo complaints");
        } else {
            console.log("Demo complaints already exist, skipped");
        }
    }

    console.log("\nAccounts (password for new accounts: " + PASSWORD + "):");
    console.table(accounts.map(([role, email, created]) => ({ role, email, status: created ? "created" : "already existed" })));

    await mongoose.disconnect();
};

run().catch(async (err) => {
    console.error(err);
    await mongoose.disconnect();
    process.exit(1);
});

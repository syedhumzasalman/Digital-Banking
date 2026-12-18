import mongoose from "mongoose";
import { CATEGORIES, COMPLAINT_TYPES, PRIORITIES, STATUSES } from "../Utilities/constants.js";
import CounterModel from "./counterSchema.js";

const EvidenceSchema = new mongoose.Schema(
    {
        url: { type: String, required: true },
        public_id: String,
        name: String,
        mimetype: String,
    },
    { _id: false }
);

const ComplaintSchema = new mongoose.Schema(
    {
        // Human readable id, e.g. CMP-000123 or FRD-000124
        complaintId: {
            type: String,
            unique: true,
            sparse: true,
        },
        complaintType: {
            type: String,
            required: [true, "Complaint type is required"],
            enum: { values: COMPLAINT_TYPES, message: "Invalid complaint type" },
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            enum: { values: CATEGORIES, message: "Invalid category" },
        },
        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true,
            minlength: [10, "Description must be at least 10 characters"],
            maxlength: [2000, "Description must be at most 2000 characters"],
        },
        priority: {
            type: String,
            required: [true, "Priority is required"],
            enum: { values: PRIORITIES, message: "Invalid priority" },
        },
        status: {
            type: String,
            enum: { values: STATUSES, message: "Invalid status" },
            default: "pending",
        },
        uploadedEvidence: {
            type: [EvidenceSchema],
            default: [],
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true,
        },
        bankId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "bank",
            required: true,
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            default: null,
        },
        resolvedAt: Date,
    },
    { timestamps: true }
);

ComplaintSchema.index({ bankId: 1, status: 1 });
ComplaintSchema.index({ assignedTo: 1, status: 1 });
ComplaintSchema.index({ createdBy: 1, createdAt: -1 });

// Auto-generate the complaint id from an atomic counter.
ComplaintSchema.pre("save", async function () {
    if (!this.isNew || this.complaintId) return;
    const counter = await CounterModel.findByIdAndUpdate(
        "complaint",
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
    );
    const prefix = this.complaintType === "Fraud" ? "FRD" : "CMP";
    this.complaintId = `${prefix}-${String(counter.seq).padStart(6, "0")}`;
});

const ComplaintModel = mongoose.model("complaint", ComplaintSchema);

export default ComplaintModel;

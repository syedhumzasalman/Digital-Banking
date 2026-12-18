import mongoose from "mongoose";
import { LOG_ACTIONS } from "../Utilities/constants.js";

// Remarks / Logs: every change to a complaint is recorded here (audit trail).
const complaintLogSchema = new mongoose.Schema(
    {
        complaint: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "complaint",
            required: true,
            index: true,
        },
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true,
        },
        authorRole: String,
        action: {
            type: String,
            enum: LOG_ACTIONS,
            required: true,
        },
        fromStatus: String,
        toStatus: String,
        note: {
            type: String,
            trim: true,
            maxlength: [1000, "Remark must be at most 1000 characters"],
        },
    },
    { timestamps: true }
);

const ComplaintLogModel = mongoose.model("complaintLog", complaintLogSchema);

export default ComplaintLogModel;

import ComplaintModel from "../Models/complaintSchema.js";
import BankModel from "../Models/bankSchema.js";
import { CATEGORIES, COMPLAINT_TYPES, PRIORITIES, STATUSES } from "../Utilities/constants.js";

// Turns [{_id: "x", count: 2}] into {x: 2, ...} with every known key present.
const toCounts = (rows, keys) => {
    const out = Object.fromEntries(keys.map((k) => [k, 0]));
    for (const r of rows) if (r._id != null) out[r._id] = r.count;
    return out;
};

const countBy = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }];

const statusSummary = async (match) => {
    const [byStatus, total] = await Promise.all([
        ComplaintModel.aggregate([{ $match: match }, ...countBy("status")]),
        ComplaintModel.countDocuments(match),
    ]);
    return { total, byStatus: toCounts(byStatus, STATUSES) };
};

export const CustomerAnalytics = async (req, res) => {
    const match = { createdBy: req.user._id };
    const [summary, byType] = await Promise.all([
        statusSummary(match),
        ComplaintModel.aggregate([{ $match: match }, ...countBy("complaintType")]),
    ]);
    res.status(200).json({
        message: "Analytics fetched",
        status: true,
        data: { ...summary, byType: toCounts(byType, COMPLAINT_TYPES) },
    });
};

export const OfficerAnalytics = async (req, res) => {
    const user = req.user;
    const assigned = { assignedTo: user._id };
    const [summary, unassigned, byPriority, highOpen] = await Promise.all([
        statusSummary(assigned),
        ComplaintModel.countDocuments({ bankId: user.bankId, assignedTo: null }),
        ComplaintModel.aggregate([{ $match: { ...assigned, status: { $ne: "resolved" } } }, ...countBy("priority")]),
        ComplaintModel.countDocuments({ ...assigned, priority: "high", status: { $ne: "resolved" } }),
    ]);
    res.status(200).json({
        message: "Analytics fetched",
        status: true,
        data: {
            ...summary,
            assigned: summary.total,
            unassigned,
            openByPriority: toCounts(byPriority, PRIORITIES),
            highPriorityOpen: highOpen,
        },
    });
};

export const AdminAnalytics = async (req, res) => {
    // Monthly trend for the last 6 months (including this one).
    const since = new Date();
    since.setMonth(since.getMonth() - 5, 1);
    since.setHours(0, 0, 0, 0);

    const [summary, byType, byCategory, byPriority, bankRows, banks, trendRows, fraudByCategory, resolution] = await Promise.all([
        statusSummary({}),
        ComplaintModel.aggregate(countBy("complaintType")),
        ComplaintModel.aggregate(countBy("category")),
        ComplaintModel.aggregate(countBy("priority")),
        ComplaintModel.aggregate([
            {
                $group: {
                    _id: "$bankId",
                    total: { $sum: 1 },
                    fraud: { $sum: { $cond: [{ $eq: ["$complaintType", "Fraud"] }, 1, 0] } },
                    resolved: { $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] } },
                    pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
                },
            },
        ]),
        BankModel.find({}).select("bankName bankCode").lean(),
        ComplaintModel.aggregate([
            { $match: { createdAt: { $gte: since } } },
            {
                $group: {
                    _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" }, t: "$complaintType" },
                    count: { $sum: 1 },
                },
            },
        ]),
        ComplaintModel.aggregate([{ $match: { complaintType: "Fraud" } }, ...countBy("category")]),
        ComplaintModel.aggregate([
            { $match: { status: "resolved", resolvedAt: { $ne: null } } },
            { $group: { _id: null, avgMs: { $avg: { $subtract: ["$resolvedAt", "$createdAt"] } } } },
        ]),
    ]);

    const byBank = banks
        .map((b) => {
            const row = bankRows.find((r) => String(r._id) === String(b._id)) || {};
            return {
                bankId: b._id,
                bankName: b.bankName,
                bankCode: b.bankCode,
                total: row.total || 0,
                fraud: row.fraud || 0,
                resolved: row.resolved || 0,
                pending: row.pending || 0,
            };
        })
        .sort((a, b) => b.total - a.total);

    const trend = [];
    for (let i = 0; i < 6; i++) {
        const d = new Date(since);
        d.setMonth(since.getMonth() + i);
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        const get = (t) => trendRows.find((r) => r._id.y === y && r._id.m === m && r._id.t === t)?.count || 0;
        trend.push({
            month: d.toLocaleString("en-US", { month: "short", year: "numeric" }),
            Complaint: get("Complaint"),
            Fraud: get("Fraud"),
        });
    }

    const avgMs = resolution[0]?.avgMs;

    res.status(200).json({
        message: "Analytics fetched",
        status: true,
        data: {
            ...summary,
            byType: toCounts(byType, COMPLAINT_TYPES),
            byCategory: toCounts(byCategory, CATEGORIES),
            byPriority: toCounts(byPriority, PRIORITIES),
            fraudByCategory: toCounts(fraudByCategory, CATEGORIES),
            byBank,
            trend,
            avgResolutionHours: avgMs ? Math.round((avgMs / 36e5) * 10) / 10 : null,
        },
    });
};

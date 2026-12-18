// Must match the backend (Utilities/constants.js)
export const COMPLAINT_TYPES = ["Complaint", "Fraud"];
export const CATEGORIES = ["ATM", "Online Banking", "Card Fraud", "KYC", "Other"];
export const PRIORITIES = ["low", "medium", "high"];
export const STATUSES = ["pending", "inProgress", "resolved"];

export const STATUS_LABEL = { pending: "Pending", inProgress: "In Progress", resolved: "Resolved" };
export const PRIORITY_LABEL = { low: "Low", medium: "Medium", high: "High" };

// Older records may not have the auto-generated id yet.
export const displayId = (c) => c?.complaintId || `#${String(c?._id || "").slice(-6)}`;

export const formatDate = (d, withTime = false) =>
    d
        ? new Date(d).toLocaleString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
        })
        : "-";

export const selectClass =
    "px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500";

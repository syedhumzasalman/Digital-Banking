import React from "react";
import Navbar from "../Navbar/Navbar";
import { PRIORITY_LABEL, STATUS_LABEL } from "../../utils/complaints";

const STATUS_STYLE = {
    pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
    inProgress: "bg-blue-100 text-blue-800 border-blue-200",
    resolved: "bg-green-100 text-green-800 border-green-200",
};
const STATUS_ICON = { pending: "⏳", inProgress: "🔄", resolved: "✅" };

export const StatusBadge = ({ status }) => (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap ${STATUS_STYLE[status] || "bg-gray-100 text-gray-700 border-gray-200"}`}>
        {STATUS_ICON[status] || "•"} {STATUS_LABEL[status] || status}
    </span>
);

const PRIORITY_STYLE = {
    low: "bg-gray-100 text-gray-700 border-gray-200",
    medium: "bg-orange-100 text-orange-700 border-orange-200",
    high: "bg-red-100 text-red-700 border-red-200",
};

export const PriorityBadge = ({ priority }) => (
    <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap ${PRIORITY_STYLE[priority] || PRIORITY_STYLE.low}`}>
        {PRIORITY_LABEL[priority] || priority}
    </span>
);

export const TypeBadge = ({ type }) => (
    <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap ${type === "Fraud" ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-indigo-50 text-indigo-700 border-indigo-200"}`}>
        {type === "Fraud" ? "🚨 Fraud" : "📝 Complaint"}
    </span>
);

export const StatCard = ({ title, value, hint, accent = "text-gray-900" }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <p className="text-gray-500 text-sm font-medium">{title}</p>
        <p className={`text-3xl font-bold mt-1 tabular-nums ${accent}`}>{value ?? "-"}</p>
        {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
);

export const Panel = ({ title, subtitle, action, children, className = "" }) => (
    <section className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-5 ${className}`}>
        {(title || action) && (
            <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                    {title && <h2 className="text-base font-semibold text-gray-800">{title}</h2>}
                    {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
                </div>
                {action}
            </div>
        )}
        {children}
    </section>
);

export const Loader = ({ text = "Loading..." }) => (
    <div className="flex flex-col items-center justify-center py-20 text-gray-500">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-gray-200 border-t-indigo-600" />
        <p className="mt-4 text-sm">{text}</p>
    </div>
);

export const ErrorBox = ({ message, onRetry }) => (
    <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-4 rounded-xl flex items-center justify-between gap-4">
        <span className="text-sm font-medium">{message}</span>
        {onRetry && (
            <button onClick={onRetry} className="text-sm font-semibold underline">
                Try again
            </button>
        )}
    </div>
);

export const EmptyState = ({ title, text, children }) => (
    <div className="text-center py-14 px-4">
        <p className="text-4xl mb-3">📭</p>
        <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
        {text && <p className="text-sm text-gray-500 mt-1">{text}</p>}
        {children && <div className="mt-5">{children}</div>}
    </div>
);

export const PageLayout = ({ title, subtitle, actions, children }) => (
    <>
        <Navbar />
        <main className="min-h-screen bg-gray-50 px-4 py-6 md:py-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-6">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{title}</h1>
                        {subtitle && <p className="text-gray-500 mt-1">{subtitle}</p>}
                    </div>
                    {actions}
                </div>
                {children}
            </div>
        </main>
    </>
);


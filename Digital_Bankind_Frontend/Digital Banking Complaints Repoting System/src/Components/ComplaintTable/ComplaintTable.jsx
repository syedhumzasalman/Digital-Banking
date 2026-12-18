import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useApi from "../../hooks/useApi";
import api from "../../api/client";
import { EmptyState, ErrorBox, Loader, PriorityBadge, StatusBadge, TypeBadge } from "../UI/ui";
import { CATEGORIES, COMPLAINT_TYPES, PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL, displayId, formatDate, selectClass } from "../../utils/complaints";

const EMPTY = { status: "", complaintType: "", category: "", priority: "", bankId: "", search: "", from: "", to: "" };

// Filterable, paginated complaint table used by the officer and the SBP admin.
const ComplaintTable = ({ endpoint, showBank = false, showCustomer = true, initialFilters = {}, pageSize = 10 }) => {
    const navigate = useNavigate();
    const [filters, setFilters] = useState({ ...EMPTY, ...initialFilters });
    const [search, setSearch] = useState(initialFilters.search || "");
    const [page, setPage] = useState(1);
    const [banks, setBanks] = useState([]);

    useEffect(() => {
        if (showBank) api.get("/bank").then((r) => setBanks(r.data.data)).catch(() => { });
    }, [showBank]);

    // Debounce the search box
    useEffect(() => {
        const t = setTimeout(() => {
            setFilters((f) => (f.search === search ? f : { ...f, search }));
            setPage(1);
        }, 350);
        return () => clearTimeout(t);
    }, [search]);

    const params = Object.fromEntries(Object.entries({ ...filters, page, limit: pageSize }).filter(([, v]) => v !== ""));
    const { data, raw, loading, error, reload } = useApi(endpoint, params);
    const pagination = raw?.pagination;

    const set = (key) => (e) => {
        setFilters((f) => ({ ...f, [key]: e.target.value }));
        setPage(1);
    };
    const active = Object.entries(filters).some(([, v]) => v !== "");

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
            {/* Filters: one row above the table */}
            <div className="p-4 border-b border-gray-100 flex flex-wrap gap-2 items-center">
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ID or description"
                    className={`${selectClass} w-full sm:w-56`}
                />
                <select value={filters.status} onChange={set("status")} className={selectClass} aria-label="Status">
                    <option value="">All statuses</option>
                    {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
                <select value={filters.complaintType} onChange={set("complaintType")} className={selectClass} aria-label="Type">
                    <option value="">All types</option>
                    {COMPLAINT_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={filters.category} onChange={set("category")} className={selectClass} aria-label="Category">
                    <option value="">All categories</option>
                    {CATEGORIES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={filters.priority} onChange={set("priority")} className={selectClass} aria-label="Priority">
                    <option value="">All priorities</option>
                    {PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}
                </select>
                {showBank && (
                    <select value={filters.bankId} onChange={set("bankId")} className={selectClass} aria-label="Bank">
                        <option value="">All banks</option>
                        {banks.map((b) => <option key={b._id} value={b._id}>{b.bankName}</option>)}
                    </select>
                )}
                <label className="text-xs text-gray-500 flex items-center gap-1">
                    From <input type="date" value={filters.from} onChange={set("from")} className={selectClass} />
                </label>
                <label className="text-xs text-gray-500 flex items-center gap-1">
                    To <input type="date" value={filters.to} onChange={set("to")} className={selectClass} />
                </label>
                {active && (
                    <button
                        onClick={() => { setFilters(EMPTY); setSearch(""); setPage(1); }}
                        className="text-sm font-semibold text-indigo-600 px-2"
                    >
                        Clear
                    </button>
                )}
            </div>

            {loading ? (
                <Loader />
            ) : error ? (
                <div className="p-4"><ErrorBox message={error} onRetry={reload} /></div>
            ) : !data?.length ? (
                <EmptyState title="No complaints found" text={active ? "Try changing the filters." : "Nothing here yet."} />
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="text-left text-gray-500 border-b bg-gray-50">
                                <th className="py-3 px-4 font-medium">ID</th>
                                <th className="py-3 px-4 font-medium">Type</th>
                                <th className="py-3 px-4 font-medium">Category</th>
                                {showBank && <th className="py-3 px-4 font-medium">Bank</th>}
                                {showCustomer && <th className="py-3 px-4 font-medium">Customer</th>}
                                <th className="py-3 px-4 font-medium">Priority</th>
                                <th className="py-3 px-4 font-medium">Status</th>
                                <th className="py-3 px-4 font-medium">Officer</th>
                                <th className="py-3 px-4 font-medium">Created</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((c) => (
                                <tr
                                    key={c._id}
                                    onClick={() => navigate(`/complaints/${c._id}`)}
                                    className="border-b last:border-0 hover:bg-indigo-50/40 cursor-pointer"
                                >
                                    <td className="py-3 px-4 font-mono text-gray-700 whitespace-nowrap">{displayId(c)}</td>
                                    <td className="py-3 px-4"><TypeBadge type={c.complaintType} /></td>
                                    <td className="py-3 px-4 text-gray-700 whitespace-nowrap">{c.category}</td>
                                    {showBank && <td className="py-3 px-4 text-gray-700 whitespace-nowrap">{c.bankId?.bankCode || "-"}</td>}
                                    {showCustomer && <td className="py-3 px-4 text-gray-700 whitespace-nowrap">{c.createdBy?.fullname || "-"}</td>}
                                    <td className="py-3 px-4"><PriorityBadge priority={c.priority} /></td>
                                    <td className="py-3 px-4"><StatusBadge status={c.status} /></td>
                                    <td className="py-3 px-4 text-gray-600 whitespace-nowrap">{c.assignedTo?.fullname || <span className="text-amber-600">Unassigned</span>}</td>
                                    <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{formatDate(c.createdAt)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {pagination && pagination.total > 0 && (
                <div className="flex items-center justify-between p-4 border-t border-gray-100 text-sm text-gray-600">
                    <span className="tabular-nums">
                        {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                    </span>
                    <div className="flex gap-2">
                        <button
                            disabled={page <= 1}
                            onClick={() => setPage((p) => p - 1)}
                            className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40"
                        >
                            Previous
                        </button>
                        <button
                            disabled={page >= pagination.pages}
                            onClick={() => setPage((p) => p + 1)}
                            className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ComplaintTable;

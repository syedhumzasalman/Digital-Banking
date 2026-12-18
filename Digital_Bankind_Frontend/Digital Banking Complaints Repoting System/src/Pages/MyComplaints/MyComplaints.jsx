import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchComplaintThunk } from '../../Store/features/complaints/complaint.thunk';
import { EmptyState, ErrorBox, Loader, PageLayout, PriorityBadge, StatusBadge, TypeBadge } from "../../Components/UI/ui";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL, displayId, formatDate, selectClass } from "../../utils/complaints";

const MyComplaints = () => {
    const dispatch = useDispatch();
    const { data: complaints, loading, error } = useSelector((state) => state.complaint);
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterPriority, setFilterPriority] = useState('all');

    useEffect(() => {
        dispatch(fetchComplaintThunk());
    }, [dispatch]);

    const filtered = useMemo(() => {
        const list = Array.isArray(complaints) ? complaints : [];
        return list
            .filter((c) => filterStatus === 'all' || c.status === filterStatus)
            .filter((c) => filterPriority === 'all' || c.priority === filterPriority);
    }, [complaints, filterStatus, filterPriority]);

    const hasFilters = filterStatus !== 'all' || filterPriority !== 'all';

    return (
        <PageLayout
            title="My Complaints"
            subtitle="Track the status of everything you have submitted"
            actions={
                <Link to="/new-complaint" className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm">
                    + New Complaint
                </Link>
            }
        >
            <div className="flex flex-wrap gap-2 mb-5">
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={selectClass} aria-label="Status">
                    <option value="all">All statuses</option>
                    {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
                <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className={selectClass} aria-label="Priority">
                    <option value="all">All priorities</option>
                    {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                </select>
                {hasFilters && (
                    <button onClick={() => { setFilterStatus('all'); setFilterPriority('all'); }} className="text-sm font-semibold text-indigo-600 px-2">
                        Clear filters
                    </button>
                )}
            </div>

            {loading ? (
                <Loader text="Loading your complaints..." />
            ) : error ? (
                <ErrorBox message={error} onRetry={() => dispatch(fetchComplaintThunk())} />
            ) : filtered.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
                    <EmptyState
                        title="No complaints found"
                        text={hasFilters ? 'Try changing the filters.' : "You haven't submitted any complaints yet."}
                    />
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {filtered.map((c) => (
                        <Link
                            key={c._id}
                            to={`/complaints/${c._id}`}
                            className="block bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-indigo-300 hover:shadow-md transition p-5"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="font-mono text-sm text-gray-500">{displayId(c)}</p>
                                    <p className="text-lg font-semibold text-gray-900 mt-0.5">{c.category}</p>
                                </div>
                                <StatusBadge status={c.status} />
                            </div>
                            <p className="text-sm text-gray-600 mt-3 line-clamp-2">{c.description}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-4">
                                <TypeBadge type={c.complaintType} />
                                <PriorityBadge priority={c.priority} />
                                {c.uploadedEvidence?.length > 0 && (
                                    <span className="text-xs text-gray-500">📎 {c.uploadedEvidence.length} file(s)</span>
                                )}
                                <span className="ml-auto text-xs text-gray-500">{formatDate(c.createdAt)}</span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </PageLayout>
    );
};

export default MyComplaints;

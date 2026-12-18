import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import api, { errorMessage } from "../../api/client";
import useApi from "../../hooks/useApi";
import EvidenceGallery from "../../Components/UI/EvidenceGallery";
import { ErrorBox, Loader, PageLayout, Panel, PriorityBadge, StatusBadge, TypeBadge } from "../../Components/UI/ui";
import { STATUSES, STATUS_LABEL, displayId, formatDate, selectClass } from "../../utils/complaints";

const ACTION_TEXT = {
    created: "Complaint submitted",
    assigned: "Assigned",
    status_change: "Status changed",
    remark: "Remark added",
};

const ROLE_TEXT = { customer: "Customer", bank_officer: "Bank Officer", sbp_admin: "SBP Admin" };

const Field = ({ label, children }) => (
    <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{label}</p>
        <div className="text-gray-900">{children}</div>
    </div>
);

const Timeline = ({ logs }) => (
    <ol className="relative border-l-2 border-gray-200 ml-2 space-y-5">
        {logs.map((l) => (
            <li key={l._id} className="ml-5 relative">
                <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-2 ring-white ${l.action === "remark" ? "bg-indigo-500" : l.toStatus === "resolved" ? "bg-green-600" : "bg-gray-400"}`} />
                <p className="text-sm font-semibold text-gray-800">
                    {ACTION_TEXT[l.action] || l.action}
                    {l.action === "status_change" && (
                        <span className="font-normal text-gray-600"> : {STATUS_LABEL[l.fromStatus] || l.fromStatus} → {STATUS_LABEL[l.toStatus] || l.toStatus}</span>
                    )}
                </p>
                {l.note && <p className="text-sm text-gray-700 mt-1 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 whitespace-pre-wrap">{l.note}</p>}
                <p className="text-xs text-gray-500 mt-1">
                    {l.action === "assigned" && l.authorRole === "customer" ? "System · auto-assignment" : `${l.author?.fullname || "System"} · ${ROLE_TEXT[l.authorRole] || ""}`} · {formatDate(l.createdAt, true)}
                </p>
            </li>
        ))}
    </ol>
);

const OfficerActions = ({ complaint, onDone }) => {
    const [status, setStatus] = useState(complaint.status);
    const [note, setNote] = useState("");
    const [remark, setRemark] = useState("");
    const [busy, setBusy] = useState(false);

    const run = async (fn, success) => {
        setBusy(true);
        try {
            await fn();
            Swal.fire({ icon: "success", title: success, timer: 1400, showConfirmButton: false });
            onDone();
        } catch (error) {
            Swal.fire({ icon: "error", title: "Could not save", text: errorMessage(error), confirmButtonColor: "#dc2626" });
        } finally {
            setBusy(false);
        }
    };

    const updateStatus = (e) => {
        e.preventDefault();
        run(async () => {
            await api.patch(`/complaint/${complaint._id}/status`, { status, note: note.trim() || undefined });
            setNote("");
        }, "Status updated");
    };

    const addRemark = (e) => {
        e.preventDefault();
        run(async () => {
            await api.post(`/complaint/${complaint._id}/remarks`, { note: remark.trim() });
            setRemark("");
        }, "Remark added");
    };

    const needsNote = status === "resolved";

    return (
        <div className="space-y-5">
            <Panel title="Update status">
                <form onSubmit={updateStatus} className="space-y-3">
                    <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${selectClass} w-full`}>
                        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select>
                    <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={3}
                        maxLength={1000}
                        placeholder={needsNote ? "Resolution note (required): what was done?" : "Note (optional)"}
                        className={`${selectClass} w-full resize-none`}
                    />
                    <button
                        disabled={busy || status === complaint.status || (needsNote && !note.trim())}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white py-2.5 rounded-xl font-semibold text-sm"
                    >
                        {busy ? "Saving..." : "Save status"}
                    </button>
                </form>
            </Panel>

            <Panel title="Add remark" subtitle="Visible to the customer in the timeline">
                <form onSubmit={addRemark} className="space-y-3">
                    <textarea
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                        rows={3}
                        maxLength={1000}
                        placeholder="e.g. Card blocked, chargeback request sent to network"
                        className={`${selectClass} w-full resize-none`}
                    />
                    <button
                        disabled={busy || !remark.trim()}
                        className="w-full bg-gray-800 hover:bg-gray-900 disabled:bg-gray-300 text-white py-2.5 rounded-xl font-semibold text-sm"
                    >
                        Add remark
                    </button>
                </form>
            </Panel>
        </div>
    );
};

const ComplaintDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const role = useSelector((state) => state.auth.user?.role);
    const { data: c, loading, error, reload } = useApi(`/complaint/${id}`);

    const back = (
        <button onClick={() => navigate(-1)} className="text-sm font-semibold text-indigo-600">← Back</button>
    );

    if (loading) return <PageLayout title="Complaint"><Loader /></PageLayout>;
    if (error) {
        return (
            <PageLayout title="Complaint" actions={back}>
                <ErrorBox message={error} />
                <Link to="/dashboard" className="inline-block mt-4 text-indigo-600 font-semibold text-sm">Go to dashboard</Link>
            </PageLayout>
        );
    }

    return (
        <PageLayout title={`Complaint ${displayId(c)}`} subtitle={`Submitted ${formatDate(c.createdAt, true)}`} actions={back}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 space-y-5">
                    <Panel>
                        <div className="flex flex-wrap gap-2 mb-5">
                            <TypeBadge type={c.complaintType} />
                            <StatusBadge status={c.status} />
                            <PriorityBadge priority={c.priority} />
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                            <Field label="Category">{c.category}</Field>
                            <Field label="Bank">{c.bankId?.bankName || "-"}</Field>
                            <Field label="Assigned officer">{c.assignedTo?.fullname || <span className="text-amber-600">Not assigned yet</span>}</Field>
                            {role !== "customer" && <Field label="Customer">{c.createdBy?.fullname} <span className="block text-xs text-gray-500">{c.createdBy?.email}</span></Field>}
                            <Field label="Last update">{formatDate(c.updatedAt, true)}</Field>
                            {c.resolvedAt && <Field label="Resolved on">{formatDate(c.resolvedAt, true)}</Field>}
                        </div>
                        <div className="mt-5">
                            <Field label="Description">
                                <p className="whitespace-pre-wrap leading-relaxed bg-gray-50 border border-gray-100 rounded-xl p-4 text-sm">{c.description}</p>
                            </Field>
                        </div>
                        <div className="mt-5">
                            <Field label={`Evidence (${c.uploadedEvidence?.length || 0})`}>
                                <EvidenceGallery evidence={c.uploadedEvidence} />
                            </Field>
                        </div>
                    </Panel>

                    <Panel title="Activity & remarks">
                        {c.logs?.length ? <Timeline logs={c.logs} /> : <p className="text-sm text-gray-500">No activity yet.</p>}
                    </Panel>
                </div>

                <div>
                    {role === "bank_officer" ? (
                        <OfficerActions key={c.status + c.logs?.length} complaint={c} onDone={reload} />
                    ) : (
                        <Panel title={role === "sbp_admin" ? "Read-only view" : "What happens next?"}>
                            <p className="text-sm text-gray-600 leading-relaxed">
                                {role === "sbp_admin"
                                    ? "SBP admins can monitor every complaint but cannot change or delete them. Updates are made by the bank officer."
                                    : "A bank officer reviews your complaint and updates its status. Every update and remark appears in the activity list."}
                            </p>
                        </Panel>
                    )}
                </div>
            </div>
        </PageLayout>
    );
};

export default ComplaintDetails;

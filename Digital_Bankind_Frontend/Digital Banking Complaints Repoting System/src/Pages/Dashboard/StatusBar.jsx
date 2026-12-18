import React from "react";
import { STATUS_LABEL } from "../../utils/complaints";

// Status colours (yellow / blue / green) always come with a label and count, never colour alone.
const SEGMENTS = [
    { key: "pending", color: "#f2a600" },
    { key: "inProgress", color: "#257de0" },
    { key: "resolved", color: "#008a17" },
];

const StatusBar = ({ byStatus, total }) => {
    if (!total) return <p className="text-sm text-gray-500">Nothing to show yet.</p>;

    return (
        <div>
            <div className="flex h-4 w-full rounded-md overflow-hidden gap-0.5 bg-white" role="img" aria-label="Status breakdown">
                {SEGMENTS.filter((s) => byStatus[s.key] > 0).map((s) => (
                    <div
                        key={s.key}
                        title={`${STATUS_LABEL[s.key]}: ${byStatus[s.key]}`}
                        style={{ width: `${(byStatus[s.key] / total) * 100}%`, background: s.color }}
                    />
                ))}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3 text-sm">
                {SEGMENTS.map((s) => (
                    <span key={s.key} className="inline-flex items-center gap-2 text-gray-700">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
                        {STATUS_LABEL[s.key]}
                        <span className="font-semibold tabular-nums">{byStatus[s.key]}</span>
                        <span className="text-gray-400 tabular-nums">({Math.round((byStatus[s.key] / total) * 100)}%)</span>
                    </span>
                ))}
            </div>
        </div>
    );
};

export default StatusBar;

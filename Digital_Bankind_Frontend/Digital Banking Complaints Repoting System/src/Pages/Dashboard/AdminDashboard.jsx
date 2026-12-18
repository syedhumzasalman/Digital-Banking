import React from "react";
import { Link } from "react-router-dom";
import {
    Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import useApi from "../../hooks/useApi";
import { ErrorBox, Loader, PageLayout, Panel, StatCard } from "../../Components/UI/ui";
import StatusBar from "./StatusBar";

// Categorical slots in fixed order: General complaints always blue, fraud always orange.
const COLOR = { Complaint: "#257de0", Fraud: "#f47230" };
const AXIS = { fontSize: 12, fill: "#666666" };
const GRID = "#e5e7eb";

const ChartTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-md px-3 py-2 text-xs">
            <p className="font-semibold text-gray-800 mb-1">{label}</p>
            {payload.map((p) => (
                <p key={p.dataKey} className="flex items-center gap-2 text-gray-700">
                    <span className="h-2 w-2 rounded-sm" style={{ background: p.color || p.fill }} />
                    {p.name}: <span className="font-semibold tabular-nums">{p.value}</span>
                </p>
            ))}
        </div>
    );
};

const legendText = (value) => <span className="text-xs text-gray-700">{value}</span>;

const AdminDashboard = () => {
    const { data: d, loading, error, reload } = useApi("/analytics/admin");

    if (loading) return <PageLayout title="SBP Analytics"><Loader text="Loading analytics..." /></PageLayout>;
    if (error) return <PageLayout title="SBP Analytics"><ErrorBox message={error} onRetry={reload} /></PageLayout>;

    const fraudPct = d.total ? Math.round((d.byType.Fraud / d.total) * 100) : 0;
    const categoryData = Object.entries(d.byCategory)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);
    const fraudCategoryData = Object.entries(d.fraudByCategory)
        .map(([name, value]) => ({ name, value }))
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value);
    const bankData = d.byBank.map((b) => ({ name: b.bankCode, bankName: b.bankName, Complaint: b.total - b.fraud, Fraud: b.fraud }));

    return (
        <PageLayout
            title="SBP Analytics Dashboard"
            subtitle="Complaints and fraud reports across all banks (read only)"
            actions={
                <Link to="/admin/complaints" className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm">
                    Browse all complaints
                </Link>
            }
        >
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <StatCard title="Total complaints" value={d.total} hint="All banks" />
                <StatCard title="Fraud reports" value={d.byType.Fraud} hint={`${fraudPct}% of all`} />
                <StatCard title="General complaints" value={d.byType.Complaint} hint={`${100 - fraudPct}% of all`} />
                <StatCard title="Open (not resolved)" value={d.byStatus.pending + d.byStatus.inProgress} hint={`${d.byStatus.pending} still pending`} />
                <StatCard
                    title="Avg. resolution time"
                    value={d.avgResolutionHours == null ? "-" : d.avgResolutionHours >= 48 ? `${Math.round(d.avgResolutionHours / 24)} days` : `${d.avgResolutionHours} h`}
                    hint={`${d.byStatus.resolved} resolved`}
                />
            </div>

            <Panel title="Status of all complaints" className="mt-5">
                <StatusBar byStatus={d.byStatus} total={d.total} />
            </Panel>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
                <Panel title="Fraud vs general complaints" subtitle="New reports per month, last 6 months">
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={d.trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={2}>
                                <CartesianGrid vertical={false} stroke={GRID} />
                                <XAxis dataKey="month" tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} />
                                <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
                                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f3f4f6" }} />
                                <Legend formatter={legendText} iconType="square" iconSize={10} />
                                <Bar dataKey="Complaint" name="General" fill={COLOR.Complaint} radius={[4, 4, 0, 0]} maxBarSize={22} />
                                <Bar dataKey="Fraud" name="Fraud" fill={COLOR.Fraud} radius={[4, 4, 0, 0]} maxBarSize={22} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Panel>

                <Panel title="Complaints by category" subtitle="All banks, all time">
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={categoryData} layout="vertical" margin={{ top: 0, right: 32, left: 8, bottom: 0 }}>
                                <CartesianGrid horizontal={false} stroke={GRID} />
                                <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
                                <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={104} />
                                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f3f4f6" }} />
                                <Bar dataKey="value" name="Complaints" fill={COLOR.Complaint} radius={[0, 4, 4, 0]} maxBarSize={22}>
                                    <LabelList dataKey="value" position="right" style={{ fontSize: 12, fill: "#191919" }} />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Panel>

                <Panel title="Complaints by bank" subtitle="General and fraud, stacked">
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={bankData} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
                                <CartesianGrid horizontal={false} stroke={GRID} />
                                <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
                                <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={64} />
                                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f3f4f6" }} labelFormatter={(code) => bankData.find((b) => b.name === code)?.bankName || code} />
                                <Legend formatter={legendText} iconType="square" iconSize={10} />
                                <Bar dataKey="Complaint" name="General" stackId="a" fill={COLOR.Complaint} stroke="#ffffff" strokeWidth={2} maxBarSize={22} />
                                <Bar dataKey="Fraud" name="Fraud" stackId="a" fill={COLOR.Fraud} stroke="#ffffff" strokeWidth={2} radius={[0, 4, 4, 0]} maxBarSize={22} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Panel>

                <Panel title="Fraud trends by channel" subtitle="Where fraud is being reported">
                    {fraudCategoryData.length === 0 ? (
                        <p className="text-sm text-gray-500">No fraud reports yet.</p>
                    ) : (
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={fraudCategoryData} layout="vertical" margin={{ top: 0, right: 32, left: 8, bottom: 0 }}>
                                    <CartesianGrid horizontal={false} stroke={GRID} />
                                    <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
                                    <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={104} />
                                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f3f4f6" }} />
                                    <Bar dataKey="value" name="Fraud reports" fill={COLOR.Fraud} radius={[0, 4, 4, 0]} maxBarSize={22}>
                                        <LabelList dataKey="value" position="right" style={{ fontSize: 12, fill: "#191919" }} />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </Panel>
            </div>

            <Panel title="Bank-wise summary" className="mt-5">
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="text-left text-gray-500 border-b">
                                <th className="py-2 pr-4 font-medium">Bank</th>
                                <th className="py-2 pr-4 font-medium text-right">Total</th>
                                <th className="py-2 pr-4 font-medium text-right">Fraud</th>
                                <th className="py-2 pr-4 font-medium text-right">Pending</th>
                                <th className="py-2 pr-4 font-medium text-right">Resolved</th>
                                <th className="py-2 font-medium text-right">Resolution rate</th>
                            </tr>
                        </thead>
                        <tbody className="tabular-nums">
                            {d.byBank.map((b) => (
                                <tr key={b.bankId} className="border-b last:border-0">
                                    <td className="py-2.5 pr-4 text-gray-800">{b.bankName} <span className="text-gray-400">({b.bankCode})</span></td>
                                    <td className="py-2.5 pr-4 text-right font-semibold">{b.total}</td>
                                    <td className="py-2.5 pr-4 text-right">{b.fraud}</td>
                                    <td className="py-2.5 pr-4 text-right">{b.pending}</td>
                                    <td className="py-2.5 pr-4 text-right">{b.resolved}</td>
                                    <td className="py-2.5 text-right">{b.total ? `${Math.round((b.resolved / b.total) * 100)}%` : "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Panel>
        </PageLayout>
    );
};

export default AdminDashboard;

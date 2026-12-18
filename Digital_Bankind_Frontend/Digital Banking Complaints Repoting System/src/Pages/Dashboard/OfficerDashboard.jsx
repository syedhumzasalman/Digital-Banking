import React from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import useApi from "../../hooks/useApi";
import { ErrorBox, Loader, PageLayout, Panel, StatCard } from "../../Components/UI/ui";
import ComplaintTable from "../../Components/ComplaintTable/ComplaintTable";
import StatusBar from "./StatusBar";

const OfficerDashboard = () => {
    const user = useSelector((state) => state.auth.user);
    const stats = useApi("/analytics/officer");
    const s = stats.data;

    return (
        <PageLayout
            title="Bank Officer Dashboard"
            subtitle={`Complaints assigned to ${user?.fullname || "you"}`}
            actions={
                <Link to="/officer/complaints" className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm">
                    All assigned complaints
                </Link>
            }
        >
            {stats.loading ? (
                <Loader />
            ) : stats.error ? (
                <ErrorBox message={stats.error} onRetry={stats.reload} />
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                        <StatCard title="Assigned to me" value={s.assigned} />
                        <StatCard title="Pending" value={s.byStatus.pending} accent="text-yellow-600" />
                        <StatCard title="In Progress" value={s.byStatus.inProgress} accent="text-blue-600" />
                        <StatCard title="Resolved" value={s.byStatus.resolved} accent="text-green-600" />
                        <StatCard title="High priority open" value={s.highPriorityOpen} accent="text-red-600" hint={s.unassigned ? `${s.unassigned} unassigned in your bank` : undefined} />
                    </div>

                    <Panel title="Pending vs Resolved" subtitle="All complaints assigned to you" className="mt-5">
                        <StatusBar byStatus={s.byStatus} total={s.total} />
                    </Panel>
                </>
            )}

            <div className="mt-5">
                <h2 className="text-base font-semibold text-gray-800 mb-3">Needs attention: pending complaints</h2>
                <ComplaintTable endpoint="/complaint/officer/assigned" initialFilters={{ status: "pending" }} pageSize={5} />
            </div>
        </PageLayout>
    );
};

export default OfficerDashboard;

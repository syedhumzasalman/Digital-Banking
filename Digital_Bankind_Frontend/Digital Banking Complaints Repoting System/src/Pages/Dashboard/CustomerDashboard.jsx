import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import useApi from "../../hooks/useApi";
import { EmptyState, ErrorBox, Loader, PageLayout, Panel, PriorityBadge, StatCard, StatusBadge, TypeBadge } from "../../Components/UI/ui";
import { displayId, formatDate } from "../../utils/complaints";
import StatusBar from "./StatusBar";

const CustomerDashboard = () => {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const stats = useApi("/analytics/customer");
  const list = useApi("/complaint/my-complaint");

  const recent = (list.data || []).slice(0, 5);

  return (
    <PageLayout
      title={`Welcome, ${user?.fullname?.split(" ")[0] || ""}`}
      subtitle="Track your banking complaints and fraud reports"
      actions={
        <Link to="/new-complaint" className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm">
          + New Complaint
        </Link>
      }
    >
      {stats.loading ? (
        <Loader text="Loading your dashboard..." />
      ) : stats.error ? (
        <ErrorBox message={stats.error} onRetry={stats.reload} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total submitted" value={stats.data.total} hint={`${stats.data.byType.Fraud} fraud reports`} />
            <StatCard title="Pending" value={stats.data.byStatus.pending} accent="text-yellow-600" />
            <StatCard title="In Progress" value={stats.data.byStatus.inProgress} accent="text-blue-600" />
            <StatCard title="Resolved" value={stats.data.byStatus.resolved} accent="text-green-600" />
          </div>

          <Panel title="Status breakdown" className="mt-5">
            <StatusBar byStatus={stats.data.byStatus} total={stats.data.total} />
          </Panel>
        </>
      )}

      <Panel
        title="Recent complaints"
        className="mt-5"
        action={<Link to="/my-complaints" className="text-sm font-semibold text-indigo-600">View all →</Link>}
      >
        {list.loading ? (
          <Loader />
        ) : list.error ? (
          <ErrorBox message={list.error} onRetry={list.reload} />
        ) : recent.length === 0 ? (
          <EmptyState title="No complaints yet" text="Submit your first complaint or fraud report.">
            <Link to="/new-complaint" className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm">New Complaint</Link>
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-4 font-medium">ID</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 pr-4 font-medium">Priority</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((c) => (
                  <tr key={c._id} onClick={() => navigate(`/complaints/${c._id}`)} className="border-b last:border-0 hover:bg-gray-50 cursor-pointer">
                    <td className="py-3 pr-4 font-mono text-gray-700">{displayId(c)}</td>
                    <td className="py-3 pr-4"><TypeBadge type={c.complaintType} /></td>
                    <td className="py-3 pr-4 text-gray-700">{c.category}</td>
                    <td className="py-3 pr-4"><PriorityBadge priority={c.priority} /></td>
                    <td className="py-3 pr-4"><StatusBadge status={c.status} /></td>
                    <td className="py-3 text-gray-500 whitespace-nowrap">{formatDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </PageLayout>
  );
};

export default CustomerDashboard;

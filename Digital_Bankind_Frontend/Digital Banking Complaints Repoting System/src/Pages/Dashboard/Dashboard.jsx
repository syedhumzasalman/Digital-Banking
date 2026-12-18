import React, { Suspense, lazy } from "react";
import { useSelector } from "react-redux";
import CustomerDashboard from "./CustomerDashboard";
import { Loader } from "../../Components/UI/ui";

// Officer and admin dashboards are loaded on demand (the admin one pulls in the chart library).
const OfficerDashboard = lazy(() => import("./OfficerDashboard"));
const AdminDashboard = lazy(() => import("./AdminDashboard"));

// One /dashboard route; what it shows depends on the role.
const Dashboard = () => {
  const role = useSelector((state) => state.auth.user?.role);

  if (role === "customer" || !role) return <CustomerDashboard />;

  return (
    <Suspense fallback={<Loader text="Loading dashboard..." />}>
      {role === "sbp_admin" ? <AdminDashboard /> : <OfficerDashboard />}
    </Suspense>
  );
};

export default Dashboard;

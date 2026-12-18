import React from "react";
import { PageLayout } from "../../Components/UI/ui";
import ComplaintTable from "../../Components/ComplaintTable/ComplaintTable";

const AllComplaints = () => (
    <PageLayout title="All Complaints" subtitle="Every complaint and fraud report across all banks (read only)">
        <ComplaintTable endpoint="/complaint/admin/all" showBank />
    </PageLayout>
);

export default AllComplaints;

import React from "react";
import { PageLayout } from "../../Components/UI/ui";
import ComplaintTable from "../../Components/ComplaintTable/ComplaintTable";

const AssignedComplaints = () => (
    <PageLayout
        title="Assigned Complaints"
        subtitle="Complaints assigned to you, plus unassigned ones from your bank. Open one to update its status or add a remark."
    >
        <ComplaintTable endpoint="/complaint/officer/assigned" />
    </PageLayout>
);

export default AssignedComplaints;

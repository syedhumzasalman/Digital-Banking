import express from "express";
import { adminOnly, authenticate, customerOnly, officerOnly } from "../Middleware/auth.js";
import { evidenceUpload } from "../Middleware/multer.js";
import {
    AddRemark,
    AllComplaints,
    ComplaintDetails,
    GenerateComplaint,
    MyComplaints,
    OfficerComplaints,
    SuggestCategory,
    UpdateComplaintStatus,
} from "../controllers/complaint.js";

const complaintRoute = express.Router();

// Customer
complaintRoute.post("/create", customerOnly, evidenceUpload, GenerateComplaint);
complaintRoute.get("/my-complaint", customerOnly, MyComplaints);
complaintRoute.post("/ai-suggest", customerOnly, SuggestCategory);

// Bank officer
complaintRoute.get("/officer/assigned", officerOnly, OfficerComplaints);
complaintRoute.patch("/:id/status", officerOnly, UpdateComplaintStatus);
complaintRoute.post("/:id/remarks", officerOnly, AddRemark);

// SBP admin (read only: there is deliberately no update or delete route for this role)
complaintRoute.get("/admin/all", adminOnly, AllComplaints);

// Details: each role only sees the complaints it is allowed to
complaintRoute.get("/:id", authenticate, ComplaintDetails);

export default complaintRoute;

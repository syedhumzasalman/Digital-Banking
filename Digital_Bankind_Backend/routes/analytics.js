import express from "express";
import { adminOnly, customerOnly, officerOnly } from "../Middleware/auth.js";
import { AdminAnalytics, CustomerAnalytics, OfficerAnalytics } from "../controllers/analytics.js";

const analyticsRoute = express.Router();

analyticsRoute.get("/customer", customerOnly, CustomerAnalytics);
analyticsRoute.get("/officer", officerOnly, OfficerAnalytics);
analyticsRoute.get("/admin", adminOnly, AdminAnalytics);

export default analyticsRoute;

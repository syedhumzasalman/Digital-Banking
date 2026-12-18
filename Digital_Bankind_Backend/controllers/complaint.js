import ComplaintModel from "../Models/complaintSchema.js";
import ComplaintLogModel from "../Models/complaintLogSchema.js";
import UserModel from "../Models/userSchema.js";
import { CATEGORIES, COMPLAINT_TYPES, PRIORITIES, STATUSES } from "../Utilities/constants.js";
import { badRequest, escapeRegex, isNonEmptyString, isValidObjectId } from "../Utilities/validation.js";
import { discardEvidence, getUploadedFiles, removeLocal, storeEvidence } from "../services/evidenceStorage.js";
import { suggestCategorization } from "../services/aiCategorizer.js";

const notFound = (res) => res.status(404).json({ message: "Complaint not found", status: false, data: null });

const addLog = (complaint, user, action, extra = {}) =>
    ComplaintLogModel.create({ complaint: complaint._id, author: user._id, authorRole: user.role, action, ...extra });

// Picks the officer of the bank with the fewest open complaints.
const pickOfficer = async (bankId) => {
    const officers = await UserModel.find({ role: "bank_officer", bankId }).select("_id fullname").lean();
    if (!officers.length) return null;

    const loads = await ComplaintModel.aggregate([
        { $match: { assignedTo: { $in: officers.map((o) => o._id) }, status: { $ne: "resolved" } } },
        { $group: { _id: "$assignedTo", count: { $sum: 1 } } },
    ]);
    const loadOf = (id) => loads.find((l) => String(l._id) === String(id))?.count || 0;

    return officers.reduce((best, o) => (loadOf(o._id) < loadOf(best._id) ? o : best), officers[0]);
};

// Mongo filter of the complaints a user may see.
const scopeFor = (user) => {
    if (user.role === "sbp_admin") return {};
    if (user.role === "bank_officer") {
        return { bankId: user.bankId, $or: [{ assignedTo: user._id }, { assignedTo: null }] };
    }
    return { createdBy: user._id };
};

// Reads the shared list filters from the query string.
const buildFilters = (query) => {
    const filter = {};
    if (STATUSES.includes(query.status)) filter.status = query.status;
    if (COMPLAINT_TYPES.includes(query.complaintType)) filter.complaintType = query.complaintType;
    if (CATEGORIES.includes(query.category)) filter.category = query.category;
    if (PRIORITIES.includes(query.priority)) filter.priority = query.priority;
    if (isValidObjectId(query.bankId)) filter.bankId = query.bankId;

    if (query.from || query.to) {
        filter.createdAt = {};
        if (query.from && !isNaN(Date.parse(query.from))) filter.createdAt.$gte = new Date(query.from);
        if (query.to && !isNaN(Date.parse(query.to))) {
            const to = new Date(query.to);
            to.setHours(23, 59, 59, 999);
            filter.createdAt.$lte = to;
        }
    }

    if (isNonEmptyString(query.search)) {
        const rx = new RegExp(escapeRegex(query.search.trim().slice(0, 100)), "i");
        filter.$or = [{ complaintId: rx }, { description: rx }];
    }
    return filter;
};

const paginate = (query) => {
    const page = Math.max(parseInt(query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 100);
    return { page, limit, skip: (page - 1) * limit };
};

const listComplaints = async (req, res, baseScope) => {
    const { page, limit, skip } = paginate(req.query);
    const filter = { $and: [buildFilters(req.query), baseScope] };

    const [data, total] = await Promise.all([
        ComplaintModel.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("createdBy", "fullname email")
            .populate("bankId", "bankName bankCode")
            .populate("assignedTo", "fullname")
            .lean(),
        ComplaintModel.countDocuments(filter),
    ]);

    res.status(200).json({
        message: "Complaints fetched",
        status: true,
        data,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
};

// ---------------- Customer ----------------

export const GenerateComplaint = async (req, res) => {
    const files = getUploadedFiles(req);
    const { complaintType, category, description, priority } = req.body || {};

    const reject = async (status, message) => {
        await removeLocal(files);
        return res.status(status).json({ message, status: false, data: null });
    };

    if (!complaintType || !category || !description || !priority) {
        return reject(400, "All required fields must be filled");
    }
    if (!COMPLAINT_TYPES.includes(complaintType)) return reject(400, "Invalid complaint type");
    if (!CATEGORIES.includes(category)) return reject(400, "Invalid category");
    if (!PRIORITIES.includes(priority)) return reject(400, "Invalid priority");
    if (typeof description !== "string" || description.trim().length < 10 || description.length > 2000) {
        return reject(400, "Description must be between 10 and 2000 characters");
    }

    const customer = await UserModel.findById(req.user._id).select("bankId").lean();
    if (!customer?.bankId) return reject(400, "Your account is not linked to a bank");

    const evidence = await storeEvidence(req, files);

    try {
        const officer = await pickOfficer(customer.bankId);

        const complaint = await ComplaintModel.create({
            complaintType,
            category,
            description: description.trim(),
            priority,
            uploadedEvidence: evidence,
            createdBy: req.user._id,
            bankId: customer.bankId,
            assignedTo: officer?._id || null,
        });

        await addLog(complaint, req.user, "created", { toStatus: "pending" });
        if (officer) {
            await addLog(complaint, req.user, "assigned", { note: `Assigned to ${officer.fullname}` });
        }

        res.status(201).json({ message: "Complaint Generated Successfully!", status: true, data: complaint });
    } catch (error) {
        await discardEvidence(evidence);
        throw error;
    }
};

export const MyComplaints = async (req, res) => {
    const data = await ComplaintModel.find({ createdBy: req.user._id })
        .sort({ createdAt: -1 })
        .populate("bankId", "bankName")
        .lean();

    res.status(200).json({ message: "Complaint fetched!", status: true, data });
};

export const SuggestCategory = async (req, res) => {
    const { description } = req.body || {};
    if (typeof description !== "string" || description.trim().length < 10) {
        return badRequest(res, "Write at least 10 characters to get a suggestion");
    }
    const data = await suggestCategorization(description.trim().slice(0, 2000));
    res.status(200).json({ message: "Suggestion ready", status: true, data });
};

// ---------------- Any role: details + timeline ----------------

export const ComplaintDetails = async (req, res) => {
    if (!isValidObjectId(req.params.id)) return notFound(res);

    const complaint = await ComplaintModel.findOne({ _id: req.params.id, ...scopeFor(req.user) })
        .populate("createdBy", "fullname email")
        .populate("bankId", "bankName bankCode")
        .populate("assignedTo", "fullname email")
        .lean();
    if (!complaint) return notFound(res);

    const logs = await ComplaintLogModel.find({ complaint: complaint._id })
        .sort({ createdAt: 1 })
        .populate("author", "fullname")
        .lean();

    res.status(200).json({ message: "Complaint fetched", status: true, data: { ...complaint, logs } });
};

// ---------------- Bank officer ----------------

export const OfficerComplaints = (req, res) => listComplaints(req, res, scopeFor(req.user));

const findForOfficer = (req) =>
    isValidObjectId(req.params.id) ? ComplaintModel.findOne({ _id: req.params.id, ...scopeFor(req.user) }) : null;

export const UpdateComplaintStatus = async (req, res) => {
    const { status, note } = req.body || {};

    if (!STATUSES.includes(status)) return badRequest(res, `Status must be one of: ${STATUSES.join(", ")}`);
    if (note !== undefined && typeof note !== "string") return badRequest(res, "Note must be text");
    if (note && note.length > 1000) return badRequest(res, "Note must be at most 1000 characters");
    if (status === "resolved" && !isNonEmptyString(note)) {
        return badRequest(res, "Please add a resolution note when resolving a complaint");
    }

    const complaint = await findForOfficer(req);
    if (!complaint) return notFound(res);
    if (complaint.status === status) return badRequest(res, `Complaint is already ${status}`);

    const fromStatus = complaint.status;
    const update = { status, resolvedAt: status === "resolved" ? new Date() : null };
    if (!complaint.assignedTo) update.assignedTo = req.user._id; // officer picks up an unassigned complaint

    const updated = await ComplaintModel.findByIdAndUpdate(complaint._id, update, { new: true, runValidators: true });

    if (update.assignedTo) await addLog(complaint, req.user, "assigned", { note: `Picked up by ${req.user.fullname}` });
    await addLog(complaint, req.user, "status_change", { fromStatus, toStatus: status, note: note?.trim() || undefined });

    res.status(200).json({ message: "Status updated", status: true, data: updated });
};

export const AddRemark = async (req, res) => {
    const { note } = req.body || {};
    if (!isNonEmptyString(note)) return badRequest(res, "Remark cannot be empty");
    if (note.length > 1000) return badRequest(res, "Remark must be at most 1000 characters");

    const complaint = await findForOfficer(req);
    if (!complaint) return notFound(res);

    if (!complaint.assignedTo) {
        await ComplaintModel.updateOne({ _id: complaint._id }, { assignedTo: req.user._id });
        await addLog(complaint, req.user, "assigned", { note: `Picked up by ${req.user.fullname}` });
    }
    const log = await addLog(complaint, req.user, "remark", { note: note.trim() });

    res.status(201).json({ message: "Remark added", status: true, data: log });
};

// ---------------- SBP admin (read only) ----------------

export const AllComplaints = (req, res) => listComplaints(req, res, {});

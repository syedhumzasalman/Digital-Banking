import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { complaintThunk } from "../../Store/features/complaints/complaint.thunk";
import { resetComplaintState } from "../../Store/features/complaints/complaint.slice";
import api, { errorMessage } from "../../api/client";
import { PageLayout } from "../../Components/UI/ui";
import { CATEGORIES, COMPLAINT_TYPES, PRIORITIES, PRIORITY_LABEL } from "../../utils/complaints";

const MAX_FILES = 5;
const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

const inputClass =
    "w-full rounded-xl border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none";

const NewComplaint = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { loading, createSuccess, error, created } = useSelector((state) => state.complaint);
    const [suggestion, setSuggestion] = useState(null);
    const [suggesting, setSuggesting] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors },
    } = useForm({ defaultValues: { complaintType: "", category: "", priority: "", description: "" } });

    const description = watch("description");

    useEffect(() => {
        if (createSuccess) {
            Swal.fire({
                icon: "success",
                title: "Complaint Submitted",
                text: `Your complaint ID is ${created?.complaintId || ""}. You can track it any time.`,
                confirmButtonColor: "#4f46e5",
            }).then(() => {
                reset();
                setSuggestion(null);
                dispatch(resetComplaintState());
                if (created?._id) navigate(`/complaints/${created._id}`);
            });
        }
    }, [createSuccess, created, dispatch, reset, navigate]);

    useEffect(() => {
        if (error) {
            Swal.fire({ icon: "error", title: "Oops!", text: error, confirmButtonColor: "#dc2626" }).then(() => {
                dispatch(resetComplaintState());
            });
        }
    }, [error, dispatch]);

    // Make sure a stale error/success from another page does not pop up here.
    useEffect(() => {
        dispatch(resetComplaintState());
    }, [dispatch]);

    const askAi = async () => {
        setSuggesting(true);
        try {
            const res = await api.post("/complaint/ai-suggest", { description });
            setSuggestion(res.data.data);
        } catch (err) {
            Swal.fire({ icon: "error", title: "No suggestion", text: errorMessage(err), confirmButtonColor: "#dc2626" });
        } finally {
            setSuggesting(false);
        }
    };

    const applySuggestion = () => {
        setValue("complaintType", suggestion.complaintType, { shouldValidate: true });
        setValue("category", suggestion.category, { shouldValidate: true });
        setValue("priority", suggestion.priority, { shouldValidate: true });
    };

    const validateFiles = (files) => {
        if (!files?.length) return true;
        if (files.length > MAX_FILES) return `You can upload at most ${MAX_FILES} files`;
        for (const f of Array.from(files)) {
            if (!ALLOWED.includes(f.type)) return `${f.name}: only JPG, PNG, WEBP or PDF`;
            if (f.size > MAX_SIZE) return `${f.name} is larger than 5 MB`;
        }
        return true;
    };

    const onSubmit = (form) => {
        const formData = new FormData();
        formData.append("complaintType", form.complaintType);
        formData.append("category", form.category);
        formData.append("description", form.description.trim());
        formData.append("priority", form.priority);
        Array.from(form.uploadedEvidence || []).forEach((file) => formData.append("uploadedEvidence", file));
        dispatch(complaintThunk(formData));
    };

    const FieldError = ({ name }) =>
        errors[name] ? <span className="text-red-500 text-xs mt-1 block">{errors[name].message}</span> : null;

    return (
        <PageLayout title="New Complaint" subtitle="Report a banking problem or fraud. Your bank's officer will be assigned automatically.">
            <div className="max-w-3xl bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

                    {/* Description first, so the AI can suggest the rest */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Describe the problem <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            rows="5"
                            {...register("description", {
                                required: "Description is required",
                                minLength: { value: 10, message: "Description must be at least 10 characters" },
                                maxLength: { value: 2000, message: "Description must be at most 2000 characters" },
                            })}
                            className={`${inputClass} resize-none`}
                            placeholder="e.g. Rs. 25,000 was debited from my account through card transactions I did not make..."
                        />
                        <FieldError name="description" />

                        <div className="mt-2 flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={askAi}
                                disabled={suggesting || (description || "").trim().length < 10}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 disabled:opacity-50"
                            >
                                ✨ {suggesting ? "Thinking..." : "Suggest category & priority"}
                            </button>
                            <span className="text-xs text-gray-500">AI reads your description and fills the fields below.</span>
                        </div>

                        {suggestion && (
                            <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm">
                                <p className="text-violet-900">
                                    Suggested: <b>{suggestion.complaintType}</b> · <b>{suggestion.category}</b> · <b>{PRIORITY_LABEL[suggestion.priority]}</b> priority
                                </p>
                                {suggestion.reason && <p className="text-violet-700 mt-1">{suggestion.reason}</p>}
                                <div className="flex gap-3 mt-3">
                                    <button type="button" onClick={applySuggestion} className="px-3 py-1.5 rounded-lg bg-violet-600 text-white font-semibold text-xs">
                                        Use suggestion
                                    </button>
                                    <button type="button" onClick={() => setSuggestion(null)} className="px-3 py-1.5 rounded-lg text-violet-700 font-semibold text-xs">
                                        Dismiss
                                    </button>
                                </div>
                                <p className="text-[11px] text-violet-500 mt-2">
                                    {suggestion.source === "gemini" ? "Suggested by Gemini AI." : "Suggested from keywords (no AI key configured)."} You can change any field.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Type <span className="text-red-500">*</span></label>
                            <select {...register("complaintType", { required: "Type is required" })} className={inputClass}>
                                <option value="">Select</option>
                                {COMPLAINT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                            <FieldError name="complaintType" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Category <span className="text-red-500">*</span></label>
                            <select {...register("category", { required: "Category is required" })} className={inputClass}>
                                <option value="">Select</option>
                                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <FieldError name="category" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Priority <span className="text-red-500">*</span></label>
                            <select {...register("priority", { required: "Priority is required" })} className={inputClass}>
                                <option value="">Select</option>
                                {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                            </select>
                            <FieldError name="priority" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Supporting documents (optional)</label>
                        <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            {...register("uploadedEvidence", { validate: validateFiles })}
                            className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                        />
                        <p className="text-xs text-gray-500 mt-1">JPG, PNG, WEBP or PDF · up to 5 files · 5 MB each</p>
                        <FieldError name="uploadedEvidence" />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-3 rounded-xl font-semibold transition-colors ${loading ? "bg-gray-400 cursor-not-allowed text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white"}`}
                    >
                        {loading ? "Submitting..." : "Submit Complaint"}
                    </button>
                </form>
            </div>
        </PageLayout>
    );
};

export default NewComplaint;

import { createAsyncThunk } from "@reduxjs/toolkit";
import api, { errorMessage } from "../../../api/client";

export const complaintThunk = createAsyncThunk("complaint/create", async (formData, { rejectWithValue }) => {
    try {
        const res = await api.post("/complaint/create", formData);
        return res.data;
    } catch (error) {
        return rejectWithValue(errorMessage(error));
    }
});

export const fetchComplaintThunk = createAsyncThunk("complaint/fetchMine", async (_, { rejectWithValue }) => {
    try {
        const res = await api.get("/complaint/my-complaint");
        return res.data;
    } catch (error) {
        return rejectWithValue(errorMessage(error));
    }
});

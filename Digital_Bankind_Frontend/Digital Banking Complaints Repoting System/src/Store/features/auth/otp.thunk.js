import { createAsyncThunk } from "@reduxjs/toolkit";
import api, { errorMessage } from "../../../api/client";

export const otpThunk = createAsyncThunk("auth/verify-otp", async (payload, { rejectWithValue }) => {
    try {
        const res = await api.post("/auth/verify-otp", payload);
        return res.data;
    } catch (error) {
        return rejectWithValue(errorMessage(error));
    }
});

export const resendOTPThunk = createAsyncThunk("auth/reset-otp", async (payload, { rejectWithValue }) => {
    try {
        const res = await api.post("/auth/reset-otp", payload);
        return res.data;
    } catch (error) {
        return rejectWithValue(errorMessage(error));
    }
});

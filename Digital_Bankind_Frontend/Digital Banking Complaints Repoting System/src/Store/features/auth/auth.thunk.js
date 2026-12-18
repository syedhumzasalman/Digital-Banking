import { createAsyncThunk } from "@reduxjs/toolkit";
import api, { errorMessage } from "../../../api/client";

// Rejected values are always { message, code?, data? } so pages can show the server message.
const toRejection = (error) => ({
    message: errorMessage(error),
    code: error?.response?.data?.code,
    data: error?.response?.data?.data,
});

export const signupThunk = createAsyncThunk("auth/signup", async (payload, { rejectWithValue }) => {
    try {
        const res = await api.post("/auth/signup", payload);
        return res.data;
    } catch (error) {
        return rejectWithValue(toRejection(error));
    }
});

export const loginThunk = createAsyncThunk("auth/login", async (payload, { rejectWithValue }) => {
    try {
        const res = await api.post("/auth/login", payload);
        return res.data;
    } catch (error) {
        return rejectWithValue(toRejection(error));
    }
});

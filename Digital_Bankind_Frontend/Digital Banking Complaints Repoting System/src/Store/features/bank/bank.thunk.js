import { createAsyncThunk } from "@reduxjs/toolkit";
import api, { errorMessage } from "../../../api/client";

export const bankThunk = createAsyncThunk("bank/getBanks", async (_, { rejectWithValue }) => {
    try {
        const res = await api.get("/bank");
        return res.data;
    } catch (error) {
        return rejectWithValue(errorMessage(error));
    }
});

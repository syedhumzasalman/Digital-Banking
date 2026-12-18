import { createSlice } from "@reduxjs/toolkit";
import { complaintThunk, fetchComplaintThunk } from "./complaint.thunk";

const complaintSlice = createSlice({
    name: "complaint",
    initialState: {
        loading: false,
        error: null,
        data: null, // the customer's complaint list
        created: null, // the complaint just submitted
        createSuccess: false,
        fetchSuccess: false,
    },
    reducers: {
        resetComplaintState: (state) => {
            state.loading = false;
            state.error = null;
            state.created = null;
            state.createSuccess = false;
        },
    },
    extraReducers: (builder) => {
        builder.addCase(complaintThunk.pending, (state) => {
            state.loading = true;
            state.error = null;
            state.createSuccess = false;
        });
        builder.addCase(complaintThunk.fulfilled, (state, { payload }) => {
            state.loading = false;
            state.createSuccess = true;
            state.created = payload?.data;
        });
        builder.addCase(complaintThunk.rejected, (state, { payload }) => {
            state.loading = false;
            state.error = payload;
        });

        builder.addCase(fetchComplaintThunk.pending, (state) => {
            state.loading = true;
            state.error = null;
            state.fetchSuccess = false;
        });
        builder.addCase(fetchComplaintThunk.fulfilled, (state, { payload }) => {
            state.loading = false;
            state.fetchSuccess = true;
            state.data = payload?.data;
        });
        builder.addCase(fetchComplaintThunk.rejected, (state, { payload }) => {
            state.loading = false;
            state.error = payload;
        });
    },
});

export const { resetComplaintState } = complaintSlice.actions;
export const complaintReducer = complaintSlice.reducer;

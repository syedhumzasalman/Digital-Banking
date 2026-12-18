import { createSlice } from "@reduxjs/toolkit";
import { otpThunk, resendOTPThunk } from "./otp.thunk";

const otpSlice = createSlice({
    name: "OTP",
    initialState: {
        loading: false,
        error: null,
        user: null,
    },
    reducers: {},
    extraReducers: (builder) => {
        for (const thunk of [otpThunk, resendOTPThunk]) {
            builder.addCase(thunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            });
            builder.addCase(thunk.fulfilled, (state, { payload }) => {
                state.loading = false;
                state.user = payload.data;
            });
            builder.addCase(thunk.rejected, (state, { payload }) => {
                state.loading = false;
                state.error = payload;
            });
        }
    },
});

export const otpReducer = otpSlice.reducer;

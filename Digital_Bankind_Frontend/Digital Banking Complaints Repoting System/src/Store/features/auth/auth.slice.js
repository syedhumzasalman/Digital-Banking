import { createSlice } from "@reduxjs/toolkit";
import { loginThunk, signupThunk } from "./auth.thunk.js";

const initialState = {
    loading: false,
    error: null,
    user: null,
    token: "",
};

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        logout: () => initialState,
    },
    extraReducers: (builder) => {
        // Signup only creates the account; the user logs in after verifying the OTP.
        builder.addCase(signupThunk.pending, (state) => {
            state.loading = true;
        });
        builder.addCase(signupThunk.fulfilled, (state) => {
            state.loading = false;
        });
        builder.addCase(signupThunk.rejected, (state, { payload }) => {
            state.loading = false;
            state.error = payload?.message;
        });

        builder.addCase(loginThunk.pending, (state) => {
            state.loading = true;
            state.error = null;
        });
        builder.addCase(loginThunk.fulfilled, (state, { payload }) => {
            state.loading = false;
            state.user = payload.data;
            state.token = payload.token;
        });
        builder.addCase(loginThunk.rejected, (state, { payload }) => {
            state.loading = false;
            state.error = payload?.message;
        });
    },
});

export const { logout } = authSlice.actions;
export const authReducer = authSlice.reducer;

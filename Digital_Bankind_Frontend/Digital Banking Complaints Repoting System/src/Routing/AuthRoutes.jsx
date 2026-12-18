import React from "react";
import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

// Pages for logged-out users only (signup, login, OTP).
const AuthRoutes = () => {
    const token = useSelector((state) => state.auth.token);
    return token ? <Navigate to="/dashboard" replace /> : <Outlet />;
};

export default AuthRoutes;

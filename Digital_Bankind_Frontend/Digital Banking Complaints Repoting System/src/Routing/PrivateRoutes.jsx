import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'

// Requires a logged-in user. With `roles`, also requires one of those roles.
const PrivateRoutes = ({ roles }) => {
    const { token, user } = useSelector((state) => state.auth)

    if (!token) return <Navigate to="/login" replace />
    if (roles && !roles.includes(user?.role)) return <Navigate to="/dashboard" replace />

    return <Outlet />
}

export default PrivateRoutes

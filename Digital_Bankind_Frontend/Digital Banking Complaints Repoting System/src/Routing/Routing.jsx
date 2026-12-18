import React from 'react'
import { Route, Routes } from 'react-router-dom'
import AuthRoutes from './AuthRoutes'
import PrivateRoutes from './PrivateRoutes'
import Signup from '../Pages/Signup/Signup'
import Login from '../Pages/Login/Login'
import Dashboard from '../Pages/Dashboard/Dashboard'
import NotFound from '../Pages/NotFound/NotFound'
import OTPVerification from '../Pages/OTPVerification/OTPVerification'
import MyComplaints from '../Pages/MyComplaints/MyComplaints'
import NewComplaint from '../Pages/NewComplaint/NewComplaint'
import UserProfile from '../Pages/Profile/userProfile'
import ComplaintDetails from '../Pages/ComplaintDetails/ComplaintDetails'
import AssignedComplaints from '../Pages/Officer/AssignedComplaints'
import AllComplaints from '../Pages/Admin/AllComplaints'

const Routing = () => {
    return (
        <Routes>

            <Route element={<AuthRoutes />}>
                <Route path="/" element={<Signup />} />
                <Route path="/login" element={<Login />} />
                <Route path="/verifiOTP" element={<OTPVerification />} />
            </Route>

            {/* Any logged-in user */}
            <Route element={<PrivateRoutes />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<UserProfile />} />
                <Route path="/complaints/:id" element={<ComplaintDetails />} />
            </Route>

            <Route element={<PrivateRoutes roles={["customer"]} />}>
                <Route path="/my-complaints" element={<MyComplaints />} />
                <Route path="/new-complaint" element={<NewComplaint />} />
            </Route>

            <Route element={<PrivateRoutes roles={["bank_officer"]} />}>
                <Route path="/officer/complaints" element={<AssignedComplaints />} />
            </Route>

            <Route element={<PrivateRoutes roles={["sbp_admin"]} />}>
                <Route path="/admin/complaints" element={<AllComplaints />} />
            </Route>

            <Route path="*" element={<NotFound />} />
        </Routes>
    )
}

export default Routing

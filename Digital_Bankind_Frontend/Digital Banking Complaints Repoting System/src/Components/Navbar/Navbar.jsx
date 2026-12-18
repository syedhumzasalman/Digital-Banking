import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { persistor } from "../../Store";
import { logout } from "../../Store/features/auth/auth.slice";

const LINKS = {
    customer: [
        { name: "Dashboard", path: "/dashboard" },
        { name: "New Complaint", path: "/new-complaint" },
        { name: "My Complaints", path: "/my-complaints" },
        { name: "Profile", path: "/profile" },
    ],
    bank_officer: [
        { name: "Dashboard", path: "/dashboard" },
        { name: "Assigned Complaints", path: "/officer/complaints" },
        { name: "Profile", path: "/profile" },
    ],
    sbp_admin: [
        { name: "Analytics", path: "/dashboard" },
        { name: "All Complaints", path: "/admin/complaints" },
        { name: "Profile", path: "/profile" },
    ],
};

const ROLE_LABEL = { customer: "Customer", bank_officer: "Bank Officer", sbp_admin: "SBP Admin" };

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const user = useSelector((state) => state.auth.user);

    const navLinks = LINKS[user?.role] || LINKS.customer;

    const isActive = (path) =>
        location.pathname === path || (path !== "/dashboard" && location.pathname.startsWith(path))
            ? "bg-indigo-600 text-white"
            : "text-gray-600 hover:bg-indigo-100";

    const handleLogout = async () => {
        dispatch(logout());
        await persistor.purge();
        navigate("/login", { replace: true });
    };

    return (
        <nav className="bg-white shadow-lg sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4">
                <div className="flex justify-between items-center h-16 gap-4">

                    <Link to="/dashboard" className="text-sm md:text-xl font-extrabold text-indigo-600 tracking-wide shrink-0">
                        🔐 SecureBank Complaint System
                    </Link>

                    <div className="hidden lg:flex items-center gap-2">
                        {navLinks.map((link) => (
                            <Link
                                key={link.path}
                                to={link.path}
                                className={`px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-300 ${isActive(link.path)}`}
                            >
                                {link.name}
                            </Link>
                        ))}

                        <span className="ml-2 px-3 py-1 rounded-full bg-gray-100 text-xs font-semibold text-gray-600">
                            {ROLE_LABEL[user?.role]}
                        </span>

                        <button
                            onClick={handleLogout}
                            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300"
                        >
                            Logout
                        </button>
                    </div>

                    <button
                        className="lg:hidden text-gray-700 text-2xl"
                        onClick={() => setIsOpen(!isOpen)}
                        aria-label="Toggle menu"
                    >
                        {isOpen ? "✖" : "☰"}
                    </button>
                </div>
            </div>

            {isOpen && (
                <div className="lg:hidden bg-white shadow-lg border-t">
                    <div className="flex flex-col p-4 gap-2">
                        <span className="text-xs font-semibold text-gray-500 px-1">
                            {user?.fullname} · {ROLE_LABEL[user?.role]}
                        </span>
                        {navLinks.map((link) => (
                            <Link
                                key={link.path}
                                to={link.path}
                                onClick={() => setIsOpen(false)}
                                className={`px-4 py-3 rounded-xl font-semibold transition-all duration-300 ${isActive(link.path)}`}
                            >
                                {link.name}
                            </Link>
                        ))}
                        <button
                            onClick={handleLogout}
                            className="bg-red-500 hover:bg-red-600 text-white px-4 py-3 rounded-xl font-semibold transition-all duration-300"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;

import axios from "axios";

// One axios instance for the whole app. The token is added automatically.
const api = axios.create({
    baseURL: import.meta.env.VITE_BASE_URL || "http://localhost:5000/api",
});

// Called once from main.jsx (avoids a circular import between the store and the thunks).
export const setupInterceptors = (store, onUnauthorized) => {
    api.interceptors.request.use((config) => {
        const token = store.getState().auth.token;
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    });

    api.interceptors.response.use(
        (res) => res,
        (error) => {
            // Expired / invalid token on a protected call: log the user out.
            if (error.response?.status === 401 && store.getState().auth.token) {
                onUnauthorized();
            }
            return Promise.reject(error);
        }
    );
};

// Best human readable message from an axios error.
export const errorMessage = (error) =>
    error?.response?.data?.message || error?.message || "Something went wrong";

export default api;

// axiosInstance.js (No change needed in the setupInterceptors function)

import axios from "axios";

export const baseURL =
    import.meta.env.VITE_API_URL || "http://localhost:5001/api/"
console.log("🔥 TARGETING BACKEND AT:", baseURL);


const createAxiosInstance = (baseURL, defaultHeaders = {}) => {
    return axios.create({
        baseURL,
        headers: {
            "Content-Type": "application/json",
            ...defaultHeaders,
        },
        withCredentials: true,
    });
};

// Function to setup interceptors
const setupInterceptors = (instance) => {
    instance.interceptors.request.use(
        (config) => {
            const token = localStorage.getItem("token");
            if (token) {
                config.headers.token = `${token}`;
            }
            return config;
        },
        (error) => {
            return Promise.reject(error);
        }
    );

    instance.interceptors.response.use(
        (response) => {
            return response;
        },
        (error) => {
            if (error.response && error.response.status === 401) {
                console.log("Unauthorized, logging out...");

                localStorage.clear();
                window.location.href = "/admin/login";
                // redirect to login page
            }
            return Promise.reject(error);
        }
    );
};

export const AUTH_INSTANCE = createAxiosInstance(`${baseURL}/auth/`);
setupInterceptors(AUTH_INSTANCE);

export const API_INSTANCE = createAxiosInstance(baseURL);
setupInterceptors(API_INSTANCE);
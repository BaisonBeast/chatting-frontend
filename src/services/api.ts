import axios from "axios";
import useChatStore from "@/store/useStore";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000",
});

api.interceptors.request.use(config => {
    const token = useChatStore.getState().user?.token;
    if (token && !config.headers.Authorization) config.headers.Authorization = "Bearer " + token;
    return config;
});

api.interceptors.response.use(response => response, error => {
    const {user, setUser} = useChatStore.getState();
    if (user && error.response?.status === 401 &&
        error.config?.headers?.Authorization === "Bearer " + user.token) {
        setUser(null);
    }
    return Promise.reject(error);
});

export default api;

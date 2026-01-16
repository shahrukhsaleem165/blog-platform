import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000",
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const shouldLogout =
        error.config && !error.config.url.includes("/auth/login");

      if (shouldLogout) {
        window.localStorage.removeItem("auth_token");
        window.localStorage.removeItem("auth_user");
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;


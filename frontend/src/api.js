import axios from "axios";
import { useAuth } from "./store";

const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = useAuth.getState().access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing = null;

function forceLogout() {
  useAuth.getState().logout();
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { response, config } = error;
    if (!response || response.status !== 401 || !config || config._retry) {
      return Promise.reject(error);
    }
    const url = config.url || "";
    if (url.includes("/auth/login") || url.includes("/auth/refresh")) {
      forceLogout();
      return Promise.reject(error);
    }
    const refresh = useAuth.getState().refresh;
    if (!refresh) {
      forceLogout();
      return Promise.reject(error);
    }
    config._retry = true;
    try {
      if (!refreshing) {
        refreshing = axios
          .post("/api/auth/refresh/", { refresh })
          .then((r) => {
            const access = r.data.access;
            useAuth.getState().setTokens(access, r.data.refresh || refresh);
            return access;
          })
          .finally(() => { refreshing = null; });
      }
      const access = await refreshing;
      config.headers.Authorization = `Bearer ${access}`;
      return api(config);
    } catch (e) {
      forceLogout();
      return Promise.reject(e);
    }
  }
);

export default api;

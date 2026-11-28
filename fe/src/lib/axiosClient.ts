import axios from "axios";
import { readSession, writeSession } from "./sessionStorage";

const axiosClient = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

axiosClient.interceptors.request.use(config => {
  const token = readSession()?.token;
  if (token && config.url !== "/login" && !config.headers.has("Authorization")) {
    config.headers.set("Authorization", "Bearer " + token);
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = readSession()?.token;
    if (token && error.response?.status === 401 && error.config?.headers?.get("Authorization") === "Bearer " + token) {
      writeSession(null);
    }
    return Promise.reject(error);
  }
);

export default axiosClient;

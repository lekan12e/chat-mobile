import axios, { type InternalAxiosRequestConfig } from "axios";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "token";

const baseService = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

baseService.interceptors.request.use(
  async (req: InternalAxiosRequestConfig) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);

    if (token) {
      req.headers["x-access-token"] = token;
    }

    return req;
  },
  (error) => Promise.reject(error)
);

export default baseService;

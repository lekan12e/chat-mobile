import axios, { type InternalAxiosRequestConfig } from "axios";
import * as SecureStore from "expo-secure-store";
import { triggerUnauthorized } from "@/utils/authSession";

const TOKEN_KEY = "token";
const AUTH_USER_ID_KEY = "auth_user_id";
const AUTH_LOGIN_AT_KEY = "auth_login_at";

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

baseService.interceptors.response.use(
	(response) => response,
	async (error) => {
		const status = error?.response?.status as number | undefined;
		const serverMessage = String(
			error?.response?.data?.message ?? error?.message ?? "",
		).toLowerCase();
		const hasToken = Boolean(await SecureStore.getItemAsync(TOKEN_KEY));
		const isTokenError =
			serverMessage.includes("token") ||
			serverMessage.includes("jwt") ||
			serverMessage.includes("unauthorized");

		if (hasToken && (status === 401 || status === 403 || isTokenError)) {
			await SecureStore.deleteItemAsync(TOKEN_KEY);
			await SecureStore.deleteItemAsync(AUTH_USER_ID_KEY);
			await SecureStore.deleteItemAsync(AUTH_LOGIN_AT_KEY);
			triggerUnauthorized();
		}

		return Promise.reject(error);
	},
);

export default baseService;

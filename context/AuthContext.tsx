/** @format */

import * as SecureStore from "expo-secure-store";
import React from "react";
import { setUnauthorizedHandler } from "@/utils/authSession";

interface AuthContextValue {
	token: string | null;
	userId: string | null;
	username: string | null;
	email: string | null;
	isAuthenticated: boolean;
	isLoading: boolean;
	signIn: (
		token: string,
		userId?: string | null,
		profile?: { username?: string | null; email?: string | null },
	) => Promise<void>;
	signOut: () => Promise<void>;
	refreshSession: () => Promise<void>;
	updateProfile: (profile: {
		username?: string | null;
		email?: string | null;
	}) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);
const AUTH_LOGIN_AT_KEY = "auth_login_at";
const AUTH_USERNAME_KEY = "auth_username";
const AUTH_EMAIL_KEY = "auth_email";
const SESSION_TTL_MS = 3 * 24 * 60 * 60 * 1000;

const decodeJwtPayload = (token: string) => {
	try {
		const base64Payload = token.split(".")[1];
		if (!base64Payload) return null;
		const normalized = base64Payload.replace(/-/g, "+").replace(/_/g, "/");
		if (!globalThis.atob) return null;
		const decoded = globalThis.atob(normalized);
		return JSON.parse(decoded) as Record<string, unknown>;
	} catch {
		return null;
	}
};

const deriveUserIdFromToken = (token?: string | null) => {
	if (!token) return null;
	const payload = decodeJwtPayload(token);
	if (!payload) return null;

	const candidate =
		payload.user_id ??
		payload.userId ??
		payload.id ??
		payload._id ??
		payload.sub;

	return typeof candidate === "string" ? candidate : null;
};

const tokenExpiredByClaim = (token?: string | null) => {
	if (!token) return true;
	const payload = decodeJwtPayload(token);
	const exp = payload?.exp;
	if (typeof exp !== "number") return false;
	return Date.now() >= exp * 1000;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
	const [token, setToken] = React.useState<string | null>(null);
	const [userId, setUserId] = React.useState<string | null>(null);
	const [username, setUsername] = React.useState<string | null>(null);
	const [email, setEmail] = React.useState<string | null>(null);
	const [isLoading, setIsLoading] = React.useState(true);
	const logoutTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

	const refreshSession = React.useCallback(async () => {
		try {
			setIsLoading(true);
			const storedToken = await SecureStore.getItemAsync("token");
			const storedUserId = await SecureStore.getItemAsync("auth_user_id");
			const storedUsername = await SecureStore.getItemAsync(AUTH_USERNAME_KEY);
			const storedEmail = await SecureStore.getItemAsync(AUTH_EMAIL_KEY);
			const storedLoginAt = await SecureStore.getItemAsync(AUTH_LOGIN_AT_KEY);
			const loginAtMs = storedLoginAt ? Number(storedLoginAt) : Number.NaN;
			const ttlExpired =
				Number.isFinite(loginAtMs) && Date.now() - loginAtMs >= SESSION_TTL_MS;
			const claimExpired = tokenExpiredByClaim(storedToken);

			if (!storedToken || ttlExpired || claimExpired) {
				await SecureStore.deleteItemAsync("token");
				await SecureStore.deleteItemAsync("auth_user_id");
				await SecureStore.deleteItemAsync(AUTH_USERNAME_KEY);
				await SecureStore.deleteItemAsync(AUTH_EMAIL_KEY);
				await SecureStore.deleteItemAsync(AUTH_LOGIN_AT_KEY);
				setToken(null);
				setUserId(null);
				setUsername(null);
				setEmail(null);
				return;
			}

			if (!Number.isFinite(loginAtMs)) {
				await SecureStore.setItemAsync(AUTH_LOGIN_AT_KEY, String(Date.now()));
			}

			setToken(storedToken);
			setUserId(storedUserId ?? deriveUserIdFromToken(storedToken));
			setUsername(storedUsername ?? null);
			setEmail(storedEmail ?? null);
		} finally {
			setIsLoading(false);
		}
	}, []);

	React.useEffect(() => {
		void refreshSession();
	}, [refreshSession]);

	const signIn = React.useCallback(
		async (
			nextToken: string,
			nextUserId?: string | null,
			profile?: { username?: string | null; email?: string | null },
		) => {
			await SecureStore.setItemAsync("token", nextToken);
			await SecureStore.setItemAsync(AUTH_LOGIN_AT_KEY, String(Date.now()));
			if (nextUserId) {
				await SecureStore.setItemAsync("auth_user_id", nextUserId);
			} else {
				await SecureStore.deleteItemAsync("auth_user_id");
			}
			if (profile?.username) {
				await SecureStore.setItemAsync(AUTH_USERNAME_KEY, profile.username);
			} else {
				await SecureStore.deleteItemAsync(AUTH_USERNAME_KEY);
			}
			if (profile?.email) {
				await SecureStore.setItemAsync(AUTH_EMAIL_KEY, profile.email);
			} else {
				await SecureStore.deleteItemAsync(AUTH_EMAIL_KEY);
			}
			setToken(nextToken);
			setUserId(nextUserId ?? null);
			setUsername(profile?.username ?? null);
			setEmail(profile?.email ?? null);
		},
		[],
	);

	const updateProfile = React.useCallback(
		async (profile: { username?: string | null; email?: string | null }) => {
			if (profile.username !== undefined) {
				if (profile.username) {
					await SecureStore.setItemAsync(AUTH_USERNAME_KEY, profile.username);
				} else {
					await SecureStore.deleteItemAsync(AUTH_USERNAME_KEY);
				}
				setUsername(profile.username ?? null);
			}
			if (profile.email !== undefined) {
				if (profile.email) {
					await SecureStore.setItemAsync(AUTH_EMAIL_KEY, profile.email);
				} else {
					await SecureStore.deleteItemAsync(AUTH_EMAIL_KEY);
				}
				setEmail(profile.email ?? null);
			}
		},
		[],
	);

	const signOut = React.useCallback(async () => {
		await SecureStore.deleteItemAsync("token");
		await SecureStore.deleteItemAsync("auth_user_id");
		await SecureStore.deleteItemAsync(AUTH_USERNAME_KEY);
		await SecureStore.deleteItemAsync(AUTH_EMAIL_KEY);
		await SecureStore.deleteItemAsync(AUTH_LOGIN_AT_KEY);
		setToken(null);
		setUserId(null);
		setUsername(null);
		setEmail(null);
	}, []);

	React.useEffect(() => {
		setUnauthorizedHandler(() => signOut());
		return () => {
			setUnauthorizedHandler(null);
		};
	}, [signOut]);

	React.useEffect(() => {
		if (logoutTimerRef.current) {
			clearTimeout(logoutTimerRef.current);
			logoutTimerRef.current = null;
		}

		if (!token) return;

		let cancelled = false;

		const scheduleLogout = async () => {
			const storedLoginAt = await SecureStore.getItemAsync(AUTH_LOGIN_AT_KEY);
			const loginAtMs = storedLoginAt ? Number(storedLoginAt) : Number.NaN;
			const expiresAt =
				Number.isFinite(loginAtMs) ? loginAtMs + SESSION_TTL_MS : Date.now();
			const msUntilExpiry = expiresAt - Date.now();

			if (cancelled) return;

			if (msUntilExpiry <= 0) {
				await signOut();
				return;
			}

			logoutTimerRef.current = setTimeout(() => {
				void signOut();
			}, msUntilExpiry);
		};

		void scheduleLogout();

		return () => {
			cancelled = true;
			if (logoutTimerRef.current) {
				clearTimeout(logoutTimerRef.current);
				logoutTimerRef.current = null;
			}
		};
	}, [signOut, token]);

	return (
		<AuthContext.Provider
			value={{
				token,
				userId,
				username,
				email,
				isAuthenticated: Boolean(token),
				isLoading,
				signIn,
				signOut,
				refreshSession,
				updateProfile,
			}}>
			{children}
		</AuthContext.Provider>
	);
};

export const useAuth = () => {
	const context = React.useContext(AuthContext);
	if (!context) {
		throw new Error("useAuth must be used inside AuthProvider.");
	}
	return context;
};

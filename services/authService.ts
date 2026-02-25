/** @format */

import baseService from "./baseService";

export interface RegisterRequest {
	username: string;
	email: string;
	password: string;
}

export interface LoginRequest {
	email: string;
	password: string;
}

export interface UpdatePasswordRequest {
	oldPassword: string;
	newPassword: string;
}

export interface AuthUser {
	id?: string;
	_id?: string;
	username?: string;
	email?: string;
	[key: string]: unknown;
}

export interface AuthData {
	token?: string;
	user?: AuthUser;
	[key: string]: unknown;
}

export interface AuthResponse {
	success?: boolean;
	message?: string;
	token?: string;
	user?: AuthUser;
	data?: AuthData;
	[key: string]: unknown;
}

export interface UpdatePasswordResponse {
	success?: boolean;
	message?: string;
	[key: string]: unknown;
}

export interface UpdateUserDataRequest {
	username?: string;
}

export interface UpdateUserDataResponse {
	success?: boolean;
	message?: string;
	user?: AuthUser;
	data?: {
		user?: AuthUser;
		[key: string]: unknown;
	};
	[key: string]: unknown;
}

const AUTH_ENDPOINTS = {
	register: "/register",
	login: "/login",
	updatePassword: "/updatePassword",
	updateUserData: "/user/updateData",
};

const authService = {
	async register(payload: RegisterRequest): Promise<AuthResponse> {
		const response = await baseService.post<AuthResponse>(
			AUTH_ENDPOINTS.register,
			payload,
		);
		return response.data;
	},

	async login(payload: LoginRequest): Promise<AuthResponse> {
		const response = await baseService.post<AuthResponse>(
			AUTH_ENDPOINTS.login,
			payload,
		);
		return response.data;
	},

	async updatePassword(
		payload: UpdatePasswordRequest,
	): Promise<UpdatePasswordResponse> {
		const response = await baseService.post<UpdatePasswordResponse>(
			AUTH_ENDPOINTS.updatePassword,
			payload,
		);
		return response.data;
	},

	async updateUserData(
		payload: UpdateUserDataRequest,
	): Promise<UpdateUserDataResponse> {
		const response = await baseService.post<UpdateUserDataResponse>(
			AUTH_ENDPOINTS.updateUserData,
			payload,
		);
		return response.data;
	},
};

export default authService;

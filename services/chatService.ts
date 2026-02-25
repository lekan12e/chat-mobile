/** @format */

import type {
	ChatActionResponse,
	CreateChatRequest,
	CreateChatResponse,
	GetChatMessagesResponse,
	GetChatsResponse,
	SearchUserResult,
	SendMessageRequest,
	SendMessageResponse,
} from "@/interfaces/chat";
import baseService from "./baseService";

const parseSearchUsers = (raw: unknown): SearchUserResult[] => {
	if (!raw || typeof raw !== "object") return [];

	const payload = raw as {
		users?: unknown;
		data?: { users?: unknown };
	};

	const list =
		(Array.isArray(payload.users) ? payload.users : null) ??
		(Array.isArray(payload.data?.users) ? payload.data?.users : null) ??
		[];

	if (!Array.isArray(list)) return [];

	return list
		.map((candidate) => {
			if (!candidate || typeof candidate !== "object") return null;
			const user = candidate as {
				_id?: string;
				id?: string;
				username?: string;
				email?: string;
				last_seen?: string;
				lastSeen?: string;
			};
			const id = user._id ?? user.id;
			if (!id || typeof id !== "string") return null;

			return {
				id,
				username: user.username ?? "Unknown user",
				email: user.email,
				lastSeen: user.last_seen ?? user.lastSeen,
			};
		})
		.filter((value): value is SearchUserResult => Boolean(value));
};

const chatService = {
	async getChats(): Promise<GetChatsResponse> {
		const response = await baseService.get<GetChatsResponse>("/chats");
		return response.data;
	},

	async getChatMessages(chatId: string): Promise<GetChatMessagesResponse> {
		const response = await baseService.get<GetChatMessagesResponse>(
			`/chat/${chatId}/message`,
		);
		return response.data;
	},

	async sendMessage(
		chatId: string,
		payload: SendMessageRequest,
	): Promise<SendMessageResponse> {
		const response = await baseService.post<SendMessageResponse>(
			`/chat/${chatId}/message`,
			payload,
		);
		return response.data;
	},

	async readMessage(messageId: string): Promise<ChatActionResponse> {
		const response = await baseService.get<ChatActionResponse>(
			`/message/${messageId}/read`,
		);
		return response.data;
	},

	async pinChat(chatId: string): Promise<ChatActionResponse> {
		const response = await baseService.get<ChatActionResponse>(
			`/chat/${chatId}/pinChat`,
		);
		return response.data;
	},

	async clearChat(chatId: string): Promise<ChatActionResponse> {
		const response = await baseService.get<ChatActionResponse>(
			`/chat/${chatId}/clear`,
		);
		return response.data;
	},

	async blockUser(userId: string): Promise<ChatActionResponse> {
		const response = await baseService.get<ChatActionResponse>(
			`/user/${userId}/blockUser`,
		);
		return response.data;
	},

	async findUser(query: string): Promise<SearchUserResult | null> {
		const normalizedQuery = query.trim();
		if (!normalizedQuery) return null;

		try {
			const response = await baseService.get("/users", {
				params: { search: normalizedQuery },
			});
			const users = parseSearchUsers(response.data);
			if (!users.length) return null;

			const lowerQuery = normalizedQuery.toLowerCase();
			const exactMatch =
				users.find((item) => item.email?.toLowerCase() === lowerQuery) ??
				users.find((item) => item.username.toLowerCase() === lowerQuery);

			console.log("Search results:", users);

			return exactMatch ?? users[0];
		} catch {
			// swallow and return null for not found/error states
		}

		return null;
	},

	async createChat(payload: CreateChatRequest): Promise<CreateChatResponse> {
		const response = await baseService.post<CreateChatResponse>(
			"/chat",
			payload,
		);
		return response.data;
	},
};

export default chatService;

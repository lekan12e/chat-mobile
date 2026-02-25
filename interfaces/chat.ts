/** @format */

export interface ChatPreviewMessage {
	message: string;
	sent_on: string;
}

export interface ChatDocument {
	_id: string;
	last_message_at?: string;
	recent_message?: ChatPreviewMessage;
}

export interface ChatInfo {
	_id: string;
	username: string;
	email: string;
	last_seen?: string;
	pinned_chats?: string[];
}

export interface ChatUnreadMessage {
	_id: string;
}

export interface ChatListItem {
	doc: ChatDocument;
	chatInfo: ChatInfo;
	unreadMessages: ChatUnreadMessage[];
}

export interface GetChatsResponse {
	chats: ChatListItem[];
}

export interface ChatMessageItem {
	_id: string;
	chat_id: string;
	sender_id: string;
	reciever_id: string;
	sent_on: string;
	message: string;
	read: boolean;
}

export interface GetChatMessagesResponse {
	messages: ChatMessageItem[];
}

export interface SendMessageRequest {
	reciever_id: string;
	message: string;
}

export interface SendMessageResponse {
	message: ChatMessageItem;
}

export interface ChatActionResponse {
	message?: string | Record<string, unknown>;
	[key: string]: unknown;
}

export interface SearchUserResult {
	id: string;
	username: string;
	email?: string;
	lastSeen?: string;
}

export interface CreateChatRequest {
	users: string[];
}

export interface CreateChatResponse {
	_id?: string;
	chat?: {
		_id?: string;
		[key: string]: unknown;
	};
	data?: {
		_id?: string;
		chat?: {
			_id?: string;
			[key: string]: unknown;
		};
		[key: string]: unknown;
	};
	[key: string]: unknown;
}

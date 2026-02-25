/** @format */

export const CHAT_PIN_UPDATED_EVENT = "chat-pin-updated";

export interface ChatPinUpdatedPayload {
	chatId: string;
	isPinned: boolean;
}


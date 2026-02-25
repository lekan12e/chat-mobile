/** @format */

import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import chatService from "@/services/chatService";
import {
	CHAT_PIN_UPDATED_EVENT,
	type ChatPinUpdatedPayload,
} from "@/utils/chatEvents";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React from "react";
import {
	ActivityIndicator,
	DeviceEventEmitter,
	Image,
	KeyboardAvoidingView,
	Modal,
	Platform,
	Pressable,
	ScrollView,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from "react-native";

type ConversationMessage = {
	id: string;
	text: string;
	time: string;
	sentOn: string;
	fromMe: boolean;
	senderId: string;
	read?: boolean;
	status?: "pending" | "sent" | "failed";
};

const toParamValue = (value: string | string[] | undefined) => {
	if (Array.isArray(value)) return value[0] ?? "";
	return value ?? "";
};

const formatClock = (timestamp: string) => {
	const date = new Date(timestamp);
	if (Number.isNaN(date.getTime())) return "";

	return date.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
	});
};

const formatLastSeenLabel = (timestamp?: string) => {
	if (!timestamp) return "offline";

	const date = new Date(timestamp);
	if (Number.isNaN(date.getTime())) return "offline";

	const diffMs = Date.now() - date.getTime();
	const minute = 60 * 1000;
	const hour = 60 * minute;
	const day = 24 * hour;
	const maxStaleWindow = 30 * day;

	// Avoid showing noisy stale values like "454d ago" before presence settles.
	if (diffMs < 0 || diffMs > maxStaleWindow) return "offline";

	if (diffMs < minute) return "last seen just now";
	if (diffMs < hour) return `last seen ${Math.floor(diffMs / minute)}m ago`;
	if (diffMs < day) return `last seen ${Math.floor(diffMs / hour)}h ago`;
	return `last seen ${Math.floor(diffMs / day)}d ago`;
};

const PINNED_CHAT_IDS_KEY = "pinned_chat_ids";

const getResponseMessage = (payload: unknown) => {
	if (!payload || typeof payload !== "object") return "";
	const maybe = payload as { message?: unknown };
	return typeof maybe.message === "string" ? maybe.message : "";
};

const updatePinnedOverrides = async (chatId: string, shouldPin: boolean) => {
	const raw = await SecureStore.getItemAsync(PINNED_CHAT_IDS_KEY);
	let parsed: unknown = [];
	if (raw) {
		try {
			parsed = JSON.parse(raw) as unknown;
		} catch {
			parsed = [];
		}
	}
	const current =
		Array.isArray(parsed) ?
			parsed.filter((item): item is string => typeof item === "string")
		:	[];

	const next =
		shouldPin ?
			Array.from(new Set([...current, chatId]))
		:	current.filter((item) => item !== chatId);

	await SecureStore.setItemAsync(PINNED_CHAT_IDS_KEY, JSON.stringify(next));
};

const Chat = () => {
	const router = useRouter();
	const { userId } = useAuth();
	const {
		emitDirectMessage,
		emitRoomMessage,
		isConnected,
		isUserOnline,
		joinChat,
		onMessage,
		onNewMessage,
		setActiveChatId,
	} = useSocket();
	const params = useLocalSearchParams<{
		id?: string | string[];
		chatUserId?: string | string[];
		name?: string | string[];
		lastSeen?: string | string[];
		isPinned?: string | string[];
	}>();

	const chatId = toParamValue(params.id);
	const chatUserId = toParamValue(params.chatUserId);
	const displayName = toParamValue(params.name) || "Conversation";
	const routeLastSeen = toParamValue(params.lastSeen);
	const routeIsPinned = toParamValue(params.isPinned) === "1";

	const scrollViewRef = React.useRef<ScrollView>(null);
	const [messages, setMessages] = React.useState<ConversationMessage[]>([]);
	const [draft, setDraft] = React.useState("");
	const [isLoading, setIsLoading] = React.useState(true);
	const [error, setError] = React.useState("");
	const [actionVisible, setActionVisible] = React.useState(false);
	const [isActionLoading, setIsActionLoading] = React.useState(false);
	const [actionError, setActionError] = React.useState("");
	const [isPinned, setIsPinned] = React.useState(routeIsPinned);
	const [isBlocked, setIsBlocked] = React.useState(false);

	const loadMessages = React.useCallback(async () => {
		if (!chatId) {
			setError("Missing chat id.");
			setIsLoading(false);
			return;
		}

		try {
			setError("");
			const response = await chatService.getChatMessages(chatId);

			const mappedMessages = response.messages
				.map((message) => {
					const fromMe =
						userId ?
							message.sender_id === userId
						:	message.sender_id !== chatUserId;

					return {
						id: message._id,
						text: message.message,
						time: formatClock(message.sent_on),
						sentOn: message.sent_on,
						fromMe,
						senderId: message.sender_id,
						read: message.read,
						status: "sent" as const,
					};
				})
				.sort(
					(a, b) => new Date(a.sentOn).getTime() - new Date(b.sentOn).getTime(),
				);

			setMessages(mappedMessages);
		} catch (err: unknown) {
			console.error("Failed to load messages:", err);
			const maybeError = err as { response?: { data?: { message?: string } } };
			setError(
				maybeError?.response?.data?.message ?? "Unable to load conversation.",
			);
		} finally {
			setIsLoading(false);
		}
	}, [chatId, chatUserId, userId]);

	React.useEffect(() => {
		void loadMessages();
	}, [loadMessages]);

	React.useEffect(() => {
		if (!messages.length) return;
		requestAnimationFrame(() => {
			scrollViewRef.current?.scrollToEnd({ animated: false });
		});
	}, [messages.length]);

	React.useEffect(() => {
		setActiveChatId(chatId || null);
		return () => setActiveChatId(null);
	}, [chatId, setActiveChatId]);

	React.useEffect(() => {
		if (!isConnected) return;
		if (!chatId) return;
		joinChat(chatId);
	}, [chatId, isConnected, joinChat]);

	React.useEffect(() => {
		if (!isConnected) return;
		if (!chatId) return;

		const handleSocketMessage = (payload: {
			chatId?: string;
			chat_id?: string;
			message?: string | Record<string, unknown>;
			text?: string;
			sender_id?: string;
			senderId?: string;
			_id?: string;
			id?: string;
			sent_on?: string;
			sentOn?: string;
		}) => {
			const nestedMessage =
				typeof payload.message === "object" && payload.message !== null ?
					(payload.message as {
						chat_id?: string;
						chatId?: string;
						message?: string;
						text?: string;
						sender_id?: string;
						senderId?: string;
						_id?: string;
						id?: string;
						sent_on?: string;
						sentOn?: string;
					})
				:	null;

			const payloadChatId =
				payload.chatId ??
				payload.chat_id ??
				nestedMessage?.chat_id ??
				nestedMessage?.chatId;
			if (!payloadChatId || payloadChatId !== chatId) return;

			const incomingId =
				payload._id ??
				payload.id ??
				nestedMessage?._id ??
				nestedMessage?.id ??
				`socket-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
			const incomingText =
				typeof payload.message === "string" ?
					payload.message
				:	(payload.text ??
					nestedMessage?.message ??
					nestedMessage?.text ??
					"You received a message.");
			const incomingSentOn =
				payload.sent_on ??
				payload.sentOn ??
				nestedMessage?.sent_on ??
				nestedMessage?.sentOn ??
				new Date().toISOString();
			const incomingSenderId =
				payload.sender_id ??
				payload.senderId ??
				nestedMessage?.sender_id ??
				nestedMessage?.senderId ??
				"";

			setMessages((prev) => {
				if (prev.some((message) => message.id === incomingId)) {
					return prev;
				}

				return [
					...prev,
					{
						id: incomingId,
						text: incomingText,
						time: formatClock(incomingSentOn),
						sentOn: incomingSentOn,
						fromMe: userId ? incomingSenderId === userId : false,
						senderId: incomingSenderId,
						read: true,
						status: "sent",
					},
				];
			});
		};

		const offMessage = onMessage(handleSocketMessage);
		const offNewMessage = onNewMessage(handleSocketMessage);

		return () => {
			offMessage();
			offNewMessage();
		};
	}, [chatId, isConnected, onMessage, onNewMessage, userId]);

	const partnerLastActivity = React.useMemo(() => {
		const partnerMessages = messages
			.filter((message) => message.senderId === chatUserId)
			.sort(
				(a, b) => new Date(b.sentOn).getTime() - new Date(a.sentOn).getTime(),
			);

		if (partnerMessages.length) {
			return partnerMessages[0].sentOn;
		}

		return routeLastSeen || undefined;
	}, [chatUserId, messages, routeLastSeen]);

	const isOnline = React.useMemo(() => {
		if (isUserOnline(chatUserId)) return true;
		if (!partnerLastActivity) return false;
		const diffMs = Date.now() - new Date(partnerLastActivity).getTime();
		return diffMs >= 0 && diffMs <= 2 * 60 * 1000;
	}, [chatUserId, isUserOnline, partnerLastActivity]);

	const statusLabel =
		isOnline ? "online" : formatLastSeenLabel(partnerLastActivity);

	const handleSend = React.useCallback(async () => {
		const text = draft.trim();
		if (!text) return;
		if (!chatId || !chatUserId) return;

		const now = new Date().toISOString();
		const tempId = `temp-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
		const optimisticMessage: ConversationMessage = {
			id: tempId,
			text,
			time: formatClock(now),
			sentOn: now,
			fromMe: true,
			senderId: userId ?? "",
			status: "pending",
		};

		setMessages((prev) => [...prev, optimisticMessage]);
		setDraft("");

		try {
			const response = await chatService.sendMessage(chatId, {
				reciever_id: chatUserId,
				message: text,
			});

			const savedMessage = response.message;
			setMessages((prev) =>
				prev.map((message) =>
					message.id === tempId ?
						{
							id: savedMessage._id,
							text: savedMessage.message,
							time: formatClock(savedMessage.sent_on),
							sentOn: savedMessage.sent_on,
							fromMe: userId ? savedMessage.sender_id === userId : true,
							senderId: savedMessage.sender_id,
							read: savedMessage.read,
							status: "sent",
						}
					:	message,
				),
			);

			emitRoomMessage({
				chatId,
				_id: savedMessage._id,
				sender_id: savedMessage.sender_id,
				reciever_id: savedMessage.reciever_id,
				sent_on: savedMessage.sent_on,
				message: savedMessage.message,
			});
			emitDirectMessage(chatUserId, {
				chatId,
				_id: savedMessage._id,
				sender_id: savedMessage.sender_id,
				reciever_id: savedMessage.reciever_id,
				sent_on: savedMessage.sent_on,
				message: savedMessage.message,
			});
		} catch {
			setMessages((prev) =>
				prev.map((message) =>
					message.id === tempId ? { ...message, status: "failed" } : message,
				),
			);
		}

		requestAnimationFrame(() => {
			scrollViewRef.current?.scrollToEnd({ animated: true });
		});
	}, [chatId, chatUserId, draft, emitDirectMessage, emitRoomMessage, userId]);

	const unreadIncomingMessages = React.useMemo(() => {
		return messages.filter(
			(message) =>
				!message.fromMe && message.status === "sent" && !message.read,
		);
	}, [messages]);

	const markMessagesAsRead = React.useCallback(async () => {
		if (!unreadIncomingMessages.length) {
			setActionVisible(false);
			return;
		}

		try {
			setIsActionLoading(true);
			setActionError("");
			await Promise.all(
				unreadIncomingMessages.map((message) =>
					chatService.readMessage(message.id),
				),
			);
			setMessages((prev) =>
				prev.map((message) =>
					!message.fromMe ? { ...message, read: true } : message,
				),
			);
			setActionVisible(false);
		} catch (err: unknown) {
			const maybeError = err as { response?: { data?: { message?: string } } };
			setActionError(
				maybeError?.response?.data?.message ??
					"Failed to mark message as read.",
			);
		} finally {
			setIsActionLoading(false);
		}
	}, [unreadIncomingMessages]);

	const togglePinChat = React.useCallback(async () => {
		if (!chatId) return;
		try {
			setIsActionLoading(true);
			setActionError("");
			const response = await chatService.pinChat(chatId);
			const messageText = getResponseMessage(response);
			const shouldPin = messageText.includes("Pinned Chat successfully");
			const shouldUnpin = messageText.includes("Unpinned Chat successfully");

			const nextIsPinned =
				shouldPin ? true : shouldUnpin ? false : !isPinned;

			setIsPinned(nextIsPinned);
			await updatePinnedOverrides(chatId, nextIsPinned);
			const payload: ChatPinUpdatedPayload = {
				chatId,
				isPinned: nextIsPinned,
			};
			DeviceEventEmitter.emit(CHAT_PIN_UPDATED_EVENT, payload);

			setActionVisible(false);
		} catch (err: unknown) {
			const maybeError = err as { response?: { data?: { message?: string } } };
			setActionError(
				maybeError?.response?.data?.message ?? "Failed to pin chat.",
			);
		} finally {
			setIsActionLoading(false);
		}
	}, [chatId, isPinned]);

	const clearChatMessages = React.useCallback(async () => {
		if (!chatId) return;
		try {
			setIsActionLoading(true);
			setActionError("");
			await chatService.clearChat(chatId);
			setMessages([]);
			setActionVisible(false);
		} catch (err: unknown) {
			const maybeError = err as { response?: { data?: { message?: string } } };
			setActionError(
				maybeError?.response?.data?.message ?? "Failed to clear chat.",
			);
		} finally {
			setIsActionLoading(false);
		}
	}, [chatId]);

	const blockChatUser = React.useCallback(async () => {
		if (!chatUserId) return;
		try {
			setIsActionLoading(true);
			setActionError("");
			const response = await chatService.blockUser(chatUserId);
			const messageText = getResponseMessage(response);
			const nowBlocked = messageText.includes("Blocked user successfully");
			const nowUnblocked = messageText.includes("Unblocked user successfully");

			if (nowBlocked || nowUnblocked) {
				setIsBlocked(nowBlocked);
			} else {
				setIsBlocked((prev) => !prev);
			}

			setActionVisible(false);
		} catch (err: unknown) {
			const maybeError = err as { response?: { data?: { message?: string } } };
			setActionError(
				maybeError?.response?.data?.message ?? "Failed to block user.",
			);
		} finally {
			setIsActionLoading(false);
		}
	}, [chatUserId]);

	return (
		<View className='flex-1 bg-[#EFF3F8]'>
			<View className='bg-white px-4 pt-14 pb-3 border-b border-gray-200'>
				<View className='flex-row items-center'>
					<TouchableOpacity onPress={() => router.back()} className='mr-3'>
						<Ionicons name='arrow-back' size={28} color='#111827' />
					</TouchableOpacity>

					<Image
						source={{
							uri: `https://api.dicebear.com/7.x/adventurer/png?seed=${displayName.toLowerCase()}`,
						}}
						className='w-11 h-11 rounded-full mr-3'
					/>

					<View className='flex-1'>
						<Text
							className='text-[22px] font-semibold text-black'
							numberOfLines={1}>
							{displayName}
						</Text>
						<View className='flex-row items-center mt-0.5'>
							<View
								className={`w-2.5 h-2.5 rounded-full mr-1.5 ${
									isOnline ? "bg-green-500" : "bg-gray-400"
								}`}
							/>
							<Text className='text-xs text-gray-500'>{statusLabel}</Text>
						</View>
					</View>

					<TouchableOpacity
						onPress={() => setActionVisible(true)}
						className='ml-3'>
						<Ionicons name='ellipsis-vertical' size={24} color='#111827' />
					</TouchableOpacity>
				</View>
			</View>

			<KeyboardAvoidingView
				className='flex-1'
				behavior={Platform.OS === "ios" ? "padding" : "height"}
				keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}>
				{isLoading ?
					<View className='flex-1 items-center justify-center'>
						<ActivityIndicator size='large' color='#075E54' />
						<Text className='text-gray-500 mt-3'>Loading conversation...</Text>
					</View>
				: error ?
					<View className='flex-1 items-center justify-center px-6'>
						<Text className='text-red-500 text-center'>{error}</Text>
						<TouchableOpacity
							onPress={loadMessages}
							className='mt-4 bg-brand px-4 py-2 rounded-xl'>
							<Text className='text-white font-semibold'>Retry</Text>
						</TouchableOpacity>
					</View>
				:	<ScrollView
						ref={scrollViewRef}
						className='flex-1 px-3 pt-3'
						keyboardShouldPersistTaps='handled'
						onContentSizeChange={() =>
							scrollViewRef.current?.scrollToEnd({ animated: false })
						}
						showsVerticalScrollIndicator={false}>
						{messages.map((msg) => (
							<View
								key={msg.id}
								className={`mb-2 ${msg.fromMe ? "items-end" : "items-start"}`}>
								<View
									className={`max-w-[78%] px-4 py-2 rounded-2xl ${
										msg.fromMe ?
											"bg-[#DCF8C6] rounded-br-md"
										:	"bg-white rounded-bl-md"
									}`}>
									<Text className='text-[15px] text-black'>{msg.text}</Text>
									<View className='flex-row items-center justify-end mt-1'>
										{msg.fromMe && msg.status === "pending" ?
											<ActivityIndicator size='small' color='#6B7280' />
										:	null}
										{msg.fromMe && msg.status === "failed" ?
											<>
												<Text className='text-[11px] text-red-500 mr-1'>
													Failed
												</Text>
												<TouchableOpacity
													onPress={() =>
														setMessages((prev) =>
															prev.filter((message) => message.id !== msg.id),
														)
													}>
													<Ionicons
														name='close-circle'
														size={14}
														color='#ef4444'
													/>
												</TouchableOpacity>
											</>
										:	<Text className='text-[11px] text-gray-500'>
												{msg.time}
											</Text>
										}
									</View>
								</View>
							</View>
						))}
					</ScrollView>
				}

				<View className='px-3 py-3'>
					<View className='flex-row items-center bg-gray-200 border border-gray-400 rounded-full px-4 py-2'>
						<Ionicons name='happy-outline' size={22} color='#6B7280' />
						<TextInput
							placeholder='Type a message'
							placeholderTextColor='#9CA3AF'
							className='flex-1 ml-2 text-[15px] outline-none'
							value={draft}
							onChangeText={setDraft}
							returnKeyType='send'
							onSubmitEditing={() => void handleSend()}
							blurOnSubmit={false}
						/>
						<TouchableOpacity
							onPress={() => void handleSend()}
							className='ml-2'>
							<Ionicons name='send' size={20} color='#075E54' />
						</TouchableOpacity>
					</View>
				</View>
			</KeyboardAvoidingView>

			<Modal visible={actionVisible} transparent animationType='fade'>
				<Pressable
					onPress={() => setActionVisible(false)}
					className='flex-1 bg-black/40 justify-end'>
					<Pressable className='bg-white rounded-t-3xl px-5 py-5'>
						<Text className='text-lg font-semibold text-black mb-4'>
							Conversation Actions
						</Text>

						<TouchableOpacity
							onPress={() => void markMessagesAsRead()}
							disabled={isActionLoading}
							className='py-3 border-b border-gray-100'>
							<Text className='text-black'>Mark Messages as Read</Text>
						</TouchableOpacity>

						<TouchableOpacity
							onPress={() => void togglePinChat()}
							disabled={isActionLoading}
							className='py-3 border-b border-gray-100 flex-row items-center justify-between'>
							<Text className='text-black'>
								{isPinned ? "Unpin Chat" : "Pin Chat"}
							</Text>
							<Ionicons name='pin' size={16} color='#075E54' />
						</TouchableOpacity>

						<TouchableOpacity
							onPress={() => void clearChatMessages()}
							disabled={isActionLoading}
							className='py-3 border-b border-gray-100'>
							<Text className='text-red-500'>Clear Chat</Text>
						</TouchableOpacity>

						<TouchableOpacity
							onPress={() => void blockChatUser()}
							disabled={isActionLoading}
							className='py-3'>
							<Text className='text-red-600 font-medium'>
								{isBlocked ? "Unblock User" : "Block User"}
							</Text>
						</TouchableOpacity>

						{isActionLoading ?
							<View className='py-2'>
								<ActivityIndicator size='small' color='#075E54' />
							</View>
						:	null}

						{actionError ?
							<Text className='text-red-500 text-sm mt-2'>{actionError}</Text>
						:	null}
					</Pressable>
				</Pressable>
			</Modal>
		</View>
	);
};

export default Chat;

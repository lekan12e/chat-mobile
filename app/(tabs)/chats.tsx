/** @format */

import ChatBody from "@/components/Chat";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import type { SearchUserResult } from "@/interfaces/chat";
import chatService from "@/services/chatService";
import {
	CHAT_PIN_UPDATED_EVENT,
	type ChatPinUpdatedPayload,
} from "@/utils/chatEvents";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as SecureStore from "expo-secure-store";
import React, { useMemo, useState } from "react";
import {
	ActivityIndicator,
	DeviceEventEmitter,
	FlatList,
	Modal,
	Pressable,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from "react-native";
import { useRouter } from "expo-router";

interface ChatItemViewModel {
	id: string;
	chatUserId: string;
	name: string;
	email?: string;
	lastSeen?: string;
	message: string;
	time: string;
	unreadCount: number;
	isPinned: boolean;
	sortKey: number;
}

const formatRelativeTime = (dateInput?: string) => {
	if (!dateInput) return "";

	const timestamp = new Date(dateInput).getTime();
	if (Number.isNaN(timestamp)) return "";

	const diffMs = Date.now() - timestamp;
	const minute = 60 * 1000;
	const hour = 60 * minute;
	const day = 24 * hour;
	const week = 7 * day;

	if (diffMs < hour) return `${Math.max(1, Math.floor(diffMs / minute))}m ago`;
	if (diffMs < day) return `${Math.floor(diffMs / hour)}h ago`;
	if (diffMs < week) return `${Math.floor(diffMs / day)}d ago`;
	return `${Math.floor(diffMs / week)}w ago`;
};

const PINNED_CHAT_IDS_KEY = "pinned_chat_ids";

const readPinnedOverrides = async () => {
	const raw = await SecureStore.getItemAsync(PINNED_CHAT_IDS_KEY);
	if (!raw) return [] as string[];

	try {
		const parsed = JSON.parse(raw) as unknown;
		return Array.isArray(parsed) ?
				parsed.filter((item): item is string => typeof item === "string")
			:	[];
	} catch {
		return [];
	}
};

const sortChats = (items: ChatItemViewModel[]) => {
	return [...items].sort((a, b) => {
		if (a.isPinned !== b.isPinned) {
			return a.isPinned ? -1 : 1;
		}
		return b.sortKey - a.sortKey;
	});
};

const isPinnedChat = (
	chat: {
		doc?: { _id?: string; isPinned?: boolean; pinned?: boolean };
		chatInfo?: { pinned_chats?: string[] };
		isPinned?: boolean;
		pinned?: boolean;
	},
	currentUserId?: string | null,
) => {
	if (typeof chat.isPinned === "boolean") return chat.isPinned;
	if (typeof chat.pinned === "boolean") return chat.pinned;
	if (typeof chat.doc?.isPinned === "boolean") return chat.doc.isPinned;
	if (typeof chat.doc?.pinned === "boolean") return chat.doc.pinned;

	const currentChatId = chat.doc?._id ?? "";
	if (!currentChatId) return false;

	const pinnedChats = chat.chatInfo?.pinned_chats ?? [];
	if (!Array.isArray(pinnedChats)) return false;

	if (currentUserId) {
		return pinnedChats.includes(currentChatId);
	}

	return pinnedChats.includes(currentChatId);
};

export default function Chat() {
	const { userId } = useAuth();
	const router = useRouter();
	const { isConnected, isUserOnline, onMessage, onNewMessage } = useSocket();
	const [modalVisible, setModalVisible] = useState(false);
	const [search, setSearch] = useState("");
	const [newChatQuery, setNewChatQuery] = useState("");
	const [foundUser, setFoundUser] = useState<SearchUserResult | null>(null);
	const [isSearchingUser, setIsSearchingUser] = useState(false);
	const [searchFeedback, setSearchFeedback] = useState("");
	const [isCreatingChat, setIsCreatingChat] = useState(false);
	const [chats, setChats] = useState<ChatItemViewModel[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [error, setError] = useState("");

	const loadChats = React.useCallback(async () => {
		try {
			setError("");
			const response = await chatService.getChats();
			const pinnedOverrides = await readPinnedOverrides();

			const mappedChats = response.chats
				.filter((chat) => {
					return Boolean(
						chat &&
						chat.doc &&
						typeof chat.doc._id === "string" &&
						chat.chatInfo &&
						typeof chat.chatInfo._id === "string",
					);
				})
				.map((chat) => {
					const fallbackTime =
						chat.doc.last_message_at ?? chat.doc.recent_message?.sent_on ?? "";
					const timeValue = fallbackTime ? new Date(fallbackTime).getTime() : 0;
					const isPinned =
						isPinnedChat(chat, userId) ||
						pinnedOverrides.includes(chat.doc._id);

					return {
						id: chat.doc._id,
						chatUserId: chat.chatInfo._id,
						name: chat.chatInfo.username ?? "Unknown user",
						email: chat.chatInfo.email,
						lastSeen: chat.chatInfo.last_seen,
						message: chat.doc.recent_message?.message ?? "No messages yet",
						time: formatRelativeTime(fallbackTime),
						unreadCount:
							Array.isArray(chat.unreadMessages) ?
								chat.unreadMessages.length
							:	0,
						isPinned,
						sortKey: Number.isNaN(timeValue) ? 0 : timeValue,
					};
				});

			setChats(sortChats(mappedChats));
		} catch (err: unknown) {
			console.error("Failed to load chats:", err);
			const maybeError = err as { response?: { data?: { message?: string } } };
			setError(maybeError?.response?.data?.message ?? "Unable to load chats.");
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	}, [userId]);

	React.useEffect(() => {
		void loadChats();
	}, [loadChats]);

	useFocusEffect(
		React.useCallback(() => {
			void loadChats();
		}, [loadChats]),
	);

	const filteredChats = useMemo(() => {
		const query = search.trim().toLowerCase().replace(/\s+/g, " ");
		if (!query) return chats;

		const tokens = query.split(" ").filter(Boolean);

		return chats.filter((chat) => {
			const name = chat.name.toLowerCase().replace(/\s+/g, " ");
			const email = (chat.email ?? "").toLowerCase().replace(/\s+/g, " ");
			const message = chat.message.toLowerCase().replace(/\s+/g, " ");
			const searchable = `${name} ${email} ${message}`;

			return tokens.every((token) => searchable.includes(token));
		});
	}, [chats, search]);

	const onRefresh = () => {
		setRefreshing(true);
		void loadChats();
	};

	React.useEffect(() => {
		if (!isConnected) return;

		const recentEventIds = new Set<string>();

		const applyIncomingMessage = (payload: {
			_id?: string;
			id?: string;
			chatId?: string;
			chat_id?: string;
			message?: string | Record<string, unknown>;
			text?: string;
			sent_on?: string;
			sentOn?: string;
			sender_id?: string;
			senderId?: string;
		}) => {
			const nestedMessage =
				typeof payload.message === "object" && payload.message !== null ?
					(payload.message as {
						_id?: string;
						id?: string;
						chat_id?: string;
						chatId?: string;
						message?: string;
						text?: string;
						sent_on?: string;
						sentOn?: string;
						sender_id?: string;
						senderId?: string;
					})
				:	null;

			const eventId = payload._id ?? payload.id ?? "";
			if (eventId && recentEventIds.has(eventId)) return;
			if (eventId) {
				recentEventIds.add(eventId);
				setTimeout(() => {
					recentEventIds.delete(eventId);
				}, 5000);
			}

			const targetChatId =
				payload.chatId ??
				payload.chat_id ??
				nestedMessage?.chat_id ??
				nestedMessage?.chatId;
			if (!targetChatId) return;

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
			let chatFound = false;

			setChats((prev) => {
				const updated = prev.map((chat) => {
					if (chat.id !== targetChatId) return chat;
					chatFound = true;

					return {
						...chat,
						message: incomingText,
						time: formatRelativeTime(incomingSentOn),
						sortKey: new Date(incomingSentOn).getTime(),
						unreadCount:
							incomingSenderId && userId && incomingSenderId !== userId ?
								chat.unreadCount + 1
							:	chat.unreadCount,
					};
				});

				if (!chatFound) return prev;

				return sortChats(updated);
			});

			if (!chatFound) {
				void loadChats();
			}
		};

		const offMessage = onMessage(applyIncomingMessage);
		const offNewMessage = onNewMessage(applyIncomingMessage);

		return () => {
			offMessage();
			offNewMessage();
		};
	}, [isConnected, loadChats, onMessage, onNewMessage, userId]);

	React.useEffect(() => {
		if (!modalVisible) return;

		const trimmed = newChatQuery.trim();
		if (!trimmed) {
			setFoundUser(null);
			setSearchFeedback("");
			setIsSearchingUser(false);
			return;
		}

		setIsSearchingUser(true);
		setSearchFeedback("");

		const timeoutId = setTimeout(() => {
			void (async () => {
				try {
					const result = await chatService.findUser(trimmed);
					if (!result || (userId && result.id === userId)) {
						setFoundUser(null);
						setSearchFeedback("User not found");
						return;
					}

					setFoundUser(result);
					setSearchFeedback(`Found: ${result.username}`);
				} finally {
					setIsSearchingUser(false);
				}
			})();
		}, 650);

		return () => clearTimeout(timeoutId);
	}, [modalVisible, newChatQuery, userId]);

	const handleContinueNewChat = async () => {
		if (!foundUser || !userId) return;
		try {
			setIsCreatingChat(true);

			const existingChat = chats.find(
				(chat) => chat.chatUserId === foundUser.id,
			);
			if (existingChat) {
				setModalVisible(false);
				setNewChatQuery("");
				setFoundUser(null);
				setSearchFeedback("");
				router.push({
					pathname: "/chat/[id]",
					params: {
						id: existingChat.id,
						chatUserId: foundUser.id,
						name: foundUser.username,
						lastSeen: foundUser.lastSeen ?? "",
						isPinned: existingChat.isPinned ? "1" : "0",
					},
				});
				return;
			}

			const created = await chatService.createChat({
				users: [foundUser.id, userId],
			});
			const createdId =
				created._id ?? created.chat?._id ?? created.data?._id ?? created.data?.chat?._id;

			if (!createdId) {
				setSearchFeedback("Unable to create chat");
				return;
			}

			setModalVisible(false);
			setNewChatQuery("");
			setFoundUser(null);
			setSearchFeedback("");
			router.push({
				pathname: "/chat/[id]",
				params: {
					id: createdId,
					chatUserId: foundUser.id,
					name: foundUser.username,
					lastSeen: foundUser.lastSeen ?? "",
					isPinned: "0",
				},
			});
		} catch {
			setSearchFeedback("Unable to create chat");
		} finally {
			setIsCreatingChat(false);
		}
	};

	React.useEffect(() => {
		const subscription = DeviceEventEmitter.addListener(
			CHAT_PIN_UPDATED_EVENT,
			(payload: ChatPinUpdatedPayload) => {
				if (!payload?.chatId) return;
				setChats((prev) =>
					sortChats(
						prev.map((chat) =>
							chat.id === payload.chatId ?
								{ ...chat, isPinned: payload.isPinned }
							:	chat,
						),
					),
				);
			},
		);

		return () => {
			subscription.remove();
		};
	}, []);

	return (
		<View className='flex-1 bg-white px-4 pt-14'>
			{/* TITLE */}
			<Text className='text-3xl font-bold text-black mb-4'>Chats</Text>

			{/* SEARCH BAR */}
			<View className='flex-row items-center bg-gray-100 rounded-full px-4 py-2 mb-4'>
				<Ionicons name='search' size={18} color='#8E8E93' />
				<TextInput
					placeholder='Search or start new chat'
					className='flex-1 ml-2 text-sm'
					value={search}
					onChangeText={setSearch}
				/>
			</View>

			{/* CHAT LIST */}
			{loading ?
				<View className='flex-1 items-center justify-center'>
					<ActivityIndicator size='large' color='#075E54' />
					<Text className='text-gray-500 mt-3'>Loading chats...</Text>
				</View>
			: error ?
				<View className='flex-1 items-center justify-center px-6'>
					<Text className='text-red-500 text-center'>{error}</Text>
					<Pressable
						onPress={loadChats}
						className='bg-brand px-4 py-2 rounded-xl mt-4'>
						<Text className='text-white font-semibold'>Retry</Text>
					</Pressable>
				</View>
			:	<FlatList
					data={filteredChats}
					keyExtractor={(item) => item.id}
					showsVerticalScrollIndicator={false}
					onRefresh={onRefresh}
					refreshing={refreshing}
					renderItem={({ item }) => (
						<ChatBody
							conversationId={item.id}
							chatUserId={item.chatUserId}
							name={item.name}
							lastSeen={item.lastSeen}
							message={item.message}
							time={item.time}
							unreadCount={item.unreadCount}
							isOnline={isUserOnline(item.chatUserId)}
							isPinned={item.isPinned}
						/>
					)}
					ListEmptyComponent={
						<Text className='text-center text-gray-500 mt-10'>
							No chats found.
						</Text>
					}
				/>
			}

			{/* FLOATING NEW CHAT BUTTON */}
			<TouchableOpacity
				onPress={() => setModalVisible(true)}
				className='absolute bottom-20 right-6 bg-brand w-14 h-14 rounded-full items-center justify-center shadow-lg'>
				<Ionicons name='chatbubble-ellipses' size={24} color='white' />
			</TouchableOpacity>

			{/* MODAL */}
			<Modal visible={modalVisible} transparent animationType='fade'>
				<View className='flex-1 bg-black/40 justify-center px-6'>
					<View className='bg-white rounded-2xl p-6'>
						<Text className='text-lg font-bold mb-4 text-black'>
							Start New Chat
						</Text>

						<TextInput
							placeholder='Enter user email or name'
							className='border border-gray-300 rounded-lg px-4 py-3 mb-4'
							value={newChatQuery}
							onChangeText={setNewChatQuery}
							autoCapitalize='none'
						/>
						{isSearchingUser ? (
							<View className='flex-row items-center mb-4'>
								<ActivityIndicator size='small' color='#075E54' />
								<Text className='text-gray-500 ml-2 text-sm'>Searching...</Text>
							</View>
						) : searchFeedback ? (
							<Text
								className={`text-sm mb-4 ${
									foundUser ? "text-green-600" : "text-red-500"
								}`}>
								{searchFeedback}
							</Text>
						) : null}

						<View className='flex-row justify-end space-x-3'>
							<Pressable
								onPress={() => {
									setModalVisible(false);
									setNewChatQuery("");
									setFoundUser(null);
									setSearchFeedback("");
								}}
								className='px-4 py-2'>
								<Text className='text-gray-500'>Cancel</Text>
							</Pressable>

							<Pressable
								onPress={() => void handleContinueNewChat()}
								disabled={!foundUser || isCreatingChat || isSearchingUser}
								className='bg-brand px-4 py-2 rounded-lg disabled:opacity-60'>
								<Text className='text-white font-semibold'>
									{isCreatingChat ? "Opening..." : "Continue"}
								</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
}

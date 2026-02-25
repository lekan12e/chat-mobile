/** @format */

import { useAuth } from "@/context/AuthContext";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import React from "react";
import { io, type Socket } from "socket.io-client";

Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldShowAlert: true,
		shouldPlaySound: true,
		shouldSetBadge: false,
		shouldShowBanner: true,
		shouldShowList: true,
	}),
});

type SocketMessagePayload = {
	chatId?: string;
	chat_id?: string;
	message?: string | Record<string, unknown>;
	text?: string;
	sender_id?: string;
	senderId?: string;
	[key: string]: unknown;
};

interface SocketContextValue {
	socket: Socket | null;
	isConnected: boolean;
	onlineUserIds: string[];
	getSocketIdByUserId: (targetUserId?: string | null) => string | null;
	isUserOnline: (targetUserId?: string | null) => boolean;
	joinChat: (chatId: string) => void;
	emitRoomMessage: (payload: Record<string, unknown>) => void;
	emitDirectMessage: (
		targetUserId: string,
		payload: Record<string, unknown>,
	) => void;
	setActiveChatId: (chatId: string | null) => void;
	onMessage: (handler: (payload: SocketMessagePayload) => void) => () => void;
	onNewMessage: (handler: (payload: SocketMessagePayload) => void) => () => void;
}

const SocketContext = React.createContext<SocketContextValue | undefined>(undefined);

const normalizeOnlineUser = (item: unknown) => {
	if (typeof item === "string") {
		return {
			userId: item,
			socketId: null,
		};
	}
	if (typeof item !== "object" || item === null) return null;

	const candidate = item as {
		user_id?: string;
		userId?: string;
		_id?: string;
		id?: string;
		socketId?: string;
		socket_id?: string;
		currentUser?: {
			user_id?: string;
			userId?: string;
			_id?: string;
			id?: string;
		};
	};

	const userId =
		candidate.currentUser?.user_id ??
		candidate.currentUser?.userId ??
		candidate.currentUser?._id ??
		candidate.currentUser?.id ??
		candidate.user_id ??
		candidate.userId ??
		candidate._id ??
		candidate.id ??
		null;
	const socketId = candidate.socketId ?? candidate.socket_id ?? null;

	if (!userId || typeof userId !== "string") return null;

	return {
		userId,
		socketId: typeof socketId === "string" ? socketId : null,
	};
};

const extractOnlineUsers = (payload: unknown): { userId: string; socketId: string | null }[] => {
	const source =
		Array.isArray(payload)
			? payload
			: typeof payload === "object" && payload !== null
				? ((payload as { Online?: unknown; online?: unknown }).Online ??
					(payload as { Online?: unknown; online?: unknown }).online)
				: [];

	if (!Array.isArray(source)) return [];

	return source
		.map(normalizeOnlineUser)
		.filter(
			(value): value is { userId: string; socketId: string | null } =>
				Boolean(value),
		);
};

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
	const { isAuthenticated, userId } = useAuth();
	const socketRef = React.useRef<Socket | null>(null);
	const activeChatIdRef = React.useRef<string | null>(null);
	const notificationPermissionRef = React.useRef(false);
	const [isConnected, setIsConnected] = React.useState(false);
	const [onlineUserIds, setOnlineUserIds] = React.useState<string[]>([]);
	const [onlineUsers, setOnlineUsers] = React.useState<
		{ userId: string; socketId: string | null }[]
	>([]);

	React.useEffect(() => {
		if (Platform.OS === "android") {
			void Notifications.setNotificationChannelAsync("default", {
				name: "default",
				importance: Notifications.AndroidImportance.HIGH,
				lightColor: "#075E54",
				lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
			});
		}
	}, []);

	React.useEffect(() => {
		if (Platform.OS === "web") return;

		const registerNotifications = async () => {
			try {
				const { status: existingStatus } =
					await Notifications.getPermissionsAsync();
				let finalStatus = existingStatus;

				if (existingStatus !== "granted") {
					const request = await Notifications.requestPermissionsAsync();
					finalStatus = request.status;
				}

				notificationPermissionRef.current = finalStatus === "granted";
				if (!notificationPermissionRef.current) {
					console.warn("Notifications permission not granted.");
					return;
				}

				// Needed for remote push with Expo push service.
				const projectId =
					Constants.expoConfig?.extra?.eas?.projectId ??
					Constants.easConfig?.projectId;
				if (!projectId) {
					console.warn(
						"Missing EAS projectId. Foreground/local notifications can work, remote push will not.",
					);
					return;
				}

				const tokenResponse = await Notifications.getExpoPushTokenAsync({
					projectId,
				});
				console.log("Expo push token:", tokenResponse.data);
			} catch (error) {
				console.error("Failed to register for notifications:", error);
			}
		};

		void registerNotifications();
	}, []);

	React.useEffect(() => {
		if (!isAuthenticated) {
			socketRef.current?.disconnect();
			socketRef.current = null;
			setIsConnected(false);
			setOnlineUserIds([]);
			setOnlineUsers([]);
			return;
		}

		const socketBaseUrl = process.env.EXPO_PUBLIC_API_URL;
		if (!socketBaseUrl) return;

		const socket = io(socketBaseUrl, {
			transports: ["websocket", "polling"],
			reconnection: true,
		});
		socketRef.current = socket;

		socket.on("connect", () => {
			setIsConnected(true);
			socket.emit("Online", {
				currentUser: {
					user_id: userId,
				},
				user_id: userId,
				userId,
				id: userId,
				socketId: socket.id,
			});
		});

		socket.on("disconnect", () => {
			setIsConnected(false);
		});

		socket.on("CheckStatus", (payload: unknown) => {
			const parsedOnlineUsers = extractOnlineUsers(payload);
			setOnlineUsers(parsedOnlineUsers);
			setOnlineUserIds(parsedOnlineUsers.map((entry) => entry.userId));
		});

		const getSenderId = (payload: SocketMessagePayload) => {
			const nestedMessage =
				typeof payload.message === "object" && payload.message !== null
					? (payload.message as { sender_id?: string; senderId?: string })
					: null;

			return (
				payload.sender_id ??
				payload.senderId ??
				nestedMessage?.sender_id ??
				nestedMessage?.senderId ??
				""
			);
		};

		const getChatId = (payload: SocketMessagePayload) => {
			const nestedMessage =
				typeof payload.message === "object" && payload.message !== null
					? (payload.message as { chat_id?: string; chatId?: string })
					: null;

			return (
				payload.chatId ??
				payload.chat_id ??
				nestedMessage?.chat_id ??
				nestedMessage?.chatId ??
				""
			);
		};

		const getMessageText = (payload: SocketMessagePayload) => {
			if (typeof payload.message === "string") return payload.message;
			if (typeof payload.text === "string") return payload.text;
			if (payload.message && typeof payload.message === "object") {
				const nested = payload.message as { message?: string; text?: string };
				return nested.message ?? nested.text ?? "You have a new message.";
			}

			return "You have a new message.";
		};

		const notifyIncoming = async (payload: SocketMessagePayload) => {
			if (Platform.OS === "web") return;
			if (!notificationPermissionRef.current) return;

			const sender = getSenderId(payload);
			if (sender && userId && sender === userId) return;
			const targetChatId = getChatId(payload);
			if (targetChatId && activeChatIdRef.current === targetChatId) return;

			const bodyText = getMessageText(payload);

			try {
				await Notifications.scheduleNotificationAsync({
					content: {
						title: "New message",
						body: bodyText,
						sound: true,
						channelId: "default",
					},
					trigger: null,
				});
			} catch (error) {
				console.error("Failed to schedule local notification:", error);
			}
		};

		socket.on("newMessage", notifyIncoming);
		socket.on("message", notifyIncoming);

		return () => {
			socket.removeAllListeners();
			socket.disconnect();
			socketRef.current = null;
		};
	}, [isAuthenticated, userId]);

	const isUserOnline = React.useCallback(
		(targetUserId?: string | null) => {
			if (!targetUserId) return false;
			return onlineUserIds.includes(targetUserId);
		},
		[onlineUserIds],
	);

	const getSocketIdByUserId = React.useCallback(
		(targetUserId?: string | null) => {
			if (!targetUserId) return null;
			const found = onlineUsers.find((entry) => entry.userId === targetUserId);
			return found?.socketId ?? null;
		},
		[onlineUsers],
	);

	const joinChat = React.useCallback((chatId: string) => {
		if (!chatId) return;
		socketRef.current?.emit("Joined", chatId);
	}, []);

	const emitRoomMessage = React.useCallback((payload: Record<string, unknown>) => {
		socketRef.current?.emit("message", payload);
	}, []);

	const emitDirectMessage = React.useCallback(
		(targetUserId: string, payload: Record<string, unknown>) => {
			const socketId = getSocketIdByUserId(targetUserId);
			if (!socketId) return;
			socketRef.current?.emit("newMessageToUser", {
				...payload,
				socketId,
			});
		},
		[getSocketIdByUserId],
	);

	const setActiveChatId = React.useCallback((chatId: string | null) => {
		activeChatIdRef.current = chatId;
	}, []);

	const onMessage = React.useCallback(
		(handler: (payload: SocketMessagePayload) => void) => {
			const socket = socketRef.current;
			if (!socket) return () => undefined;
			socket.on("message", handler);
			return () => socket.off("message", handler);
		},
		[],
	);

	const onNewMessage = React.useCallback(
		(handler: (payload: SocketMessagePayload) => void) => {
			const socket = socketRef.current;
			if (!socket) return () => undefined;
			socket.on("newMessage", handler);
			return () => socket.off("newMessage", handler);
		},
		[],
	);

	return (
		<SocketContext.Provider
			value={{
				socket: socketRef.current,
				isConnected,
				onlineUserIds,
				getSocketIdByUserId,
				isUserOnline,
				joinChat,
				emitRoomMessage,
				emitDirectMessage,
				setActiveChatId,
				onMessage,
				onNewMessage,
			}}>
			{children}
		</SocketContext.Provider>
	);
};

export const useSocket = () => {
	const context = React.useContext(SocketContext);
	if (!context) {
		throw new Error("useSocket must be used inside SocketProvider.");
	}
	return context;
};

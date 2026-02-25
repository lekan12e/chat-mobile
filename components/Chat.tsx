/** @format */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
interface ChatProps {
	conversationId: string;
	chatUserId: string;
	name: string;
	lastSeen?: string;
	message: string;
	time: string;
	unreadCount?: number;
	isOnline?: boolean;
	isPinned?: boolean;
}

const ChatBody = ({
	conversationId,
	chatUserId,
	name,
	lastSeen,
	message,
	time,
	unreadCount = 0,
	isOnline = false,
	isPinned = false,
}: ChatProps) => {
	const router = useRouter();
	const unreadLabel = unreadCount > 9 ? "9+" : `${unreadCount}`;

	return (
		<TouchableOpacity
			onPress={() =>
				router.push({
					pathname: "/chat/[id]",
					params: {
						id: conversationId,
						chatUserId,
						name,
						lastSeen: lastSeen ?? "",
						isPinned: isPinned ? "1" : "0",
					},
				})
			}
			className='flex-row items-center py-4 border-b border-gray-100'>
			<View className='w-12 h-12 bg-brand-light rounded-full items-center justify-center mr-3 relative'>
				<Text className='text-lg font-bold text-brand'>{name.charAt(0)}</Text>
				{isOnline ? (
					<View className='absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-white' />
				) : null}
			</View>
			<View className='flex-1'>
				<Text className='font-semibold text-black'>{name}</Text>
				<Text numberOfLines={1} className='text-gray-500 text-sm'>
					{message}
				</Text>
			</View>
			<View className='items-end'>
				<View className='flex-row items-center'>
					{isPinned ? (
						<Ionicons name='pin' size={12} color='#075E54' />
					) : null}
					<Text className='text-xs text-gray-400 ml-1'>{time}</Text>
				</View>
				{unreadCount > 0 ?
					<View className='mt-1 min-w-5 h-5 px-1 bg-red-500 rounded-full items-center justify-center'>
						<Text className='text-[10px] font-semibold text-white'>
							{unreadLabel}
						</Text>
					</View>
				:	null}
			</View>
		</TouchableOpacity>
	);
};

export default ChatBody;

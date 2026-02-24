/** @format */

import { useRouter } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
interface ChatProps {
	conversationId: string;
	name: string;
	message: string;
	time: string;
}

const ChatBody = ({ conversationId, name, message, time }: ChatProps) => {
	const router = useRouter();
	return (
		<TouchableOpacity
			onPress={() => router.push(`/chat/${conversationId}`)}
			className='flex-row items-center py-4 border-b border-gray-100'>
			<View className='w-12 h-12 bg-green-200 rounded-full items-center justify-center mr-3'>
				<Text className='text-lg font-bold text-green-700'>
					{name.charAt(0)}
				</Text>
			</View>
			<View className='flex-1'>
				<Text className='font-semibold text-black'>{name}</Text>
				<Text numberOfLines={1} className='text-gray-500 text-sm'>
					{message}
				</Text>
			</View>
			<Text className='text-xs text-gray-400'>{time}</Text>
		</TouchableOpacity>
	);
};

export default ChatBody;

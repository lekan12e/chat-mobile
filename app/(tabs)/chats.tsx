/** @format */

import ChatBody from "@/components/Chat";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
	FlatList,
	Modal,
	Pressable,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from "react-native";

const dummyChats = [
	{ id: "1", name: "Sadiq", message: "Whats up", time: "5h ago" },
	{ id: "2", name: "Mili", message: "I no dey stress o...", time: "1y ago" },
	{ id: "3", name: "Ronny", message: "Free me", time: "1y ago" },
	{ id: "4", name: "Odokwu", message: "How far?", time: "2d ago" },
	{ id: "5", name: "Chidi", message: "Abeg free me", time: "3d ago" },
	{ id: "6", name: "Sadiq", message: "Whats up", time: "5h ago" },
	{ id: "7", name: "Mili", message: "I no dey stress o...", time: "1y ago" },
	{ id: "8", name: "Ronny", message: "Free me", time: "1y ago" },
	{ id: "9", name: "Odokwu", message: "How far?", time: "2d ago" },
	{ id: "10", name: "Chidi", message: "Abeg free me", time: "3d ago" },
	{ id: "11", name: "Sadiq", message: "Whats up", time: "5h ago" },
	{ id: "12", name: "Mili", message: "I no dey stress o...", time: "1y ago" },
	{ id: "13", name: "Ronny", message: "Free me", time: "1y ago" },
	{ id: "14", name: "Odokwu", message: "How far?", time: "2d ago" },
	{ id: "15", name: "Chidi", message: "Abeg free me", time: "3d ago" },
];

export default function Chat() {
	const [modalVisible, setModalVisible] = useState(false);
	const [search, setSearch] = useState("");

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
			<FlatList
				data={dummyChats}
				keyExtractor={(item) => item.id}
				showsVerticalScrollIndicator={false}
				renderItem={({ item }) => (
					<ChatBody conversationId={item.id} {...item} />
				)}
			/>

			{/* FLOATING NEW CHAT BUTTON */}
			<TouchableOpacity
				onPress={() => setModalVisible(true)}
				className='absolute bottom-8 right-6 bg-[#075E54] w-14 h-14 rounded-full items-center justify-center shadow-lg'>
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
						/>

						<View className='flex-row justify-end space-x-3'>
							<Pressable
								onPress={() => setModalVisible(false)}
								className='px-4 py-2'>
								<Text className='text-gray-500'>Cancel</Text>
							</Pressable>

							<Pressable className='bg-[#075E54] px-4 py-2 rounded-lg'>
								<Text className='text-white font-semibold'>Continue</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
}

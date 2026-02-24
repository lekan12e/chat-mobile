/** @format */

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	Image,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from "react-native";

type Message = {
	id: string;
	text: string;
	time: string;
	fromMe: boolean;
};

const mockMessages: Message[] = [
	{ id: "1", text: "Hey, how far?", time: "8:12 AM", fromMe: false },
	{ id: "2", text: "I dey good! You nko?", time: "8:13 AM", fromMe: true },
	{
		id: "3",
		text: "I dey alright. You fit send that update?",
		time: "8:14 AM",
		fromMe: false,
	},
	{ id: "4", text: "Yes, I just sent it now.", time: "8:15 AM", fromMe: true },
	{ id: "5", text: "Seen. Clean work!", time: "8:16 AM", fromMe: false },
	{
		id: "6",
		text: "Perfect. Make we ship am today.",
		time: "8:17 AM",
		fromMe: true,
	},
	{ id: "7", text: "No wahala, I am on it.", time: "8:18 AM", fromMe: false },
	{ id: "8", text: "Nice one", time: "8:19 AM", fromMe: true },
	{ id: "9", text: "Thanks", time: "8:20 AM", fromMe: false },
	{ id: "10", text: "You are welcome", time: "8:21 AM", fromMe: true },
	{ id: "11", text: "Thanks", time: "8:22 AM", fromMe: false },
	{ id: "12", text: "You are welcome", time: "8:23 AM", fromMe: true },
	{ id: "13", text: "Thanks", time: "8:24 AM", fromMe: false },
	{ id: "14", text: "You are welcome", time: "8:25 AM", fromMe: true },
	{ id: "15", text: "Thanks", time: "8:26 AM", fromMe: false },
	{ id: "16", text: "You are welcome", time: "8:27 AM", fromMe: true },
	{ id: "17", text: "Thanks", time: "8:28 AM", fromMe: false },
	{ id: "18", text: "You are welcome", time: "8:29 AM", fromMe: true },
	{ id: "19", text: "Thanks", time: "8:30 AM", fromMe: false },
	{ id: "20", text: "You are welcome", time: "8:31 AM", fromMe: true },
];

const conversationNames: Record<string, string> = {
	"1": "Sadiq",
	"2": "Mili",
	"3": "Ronny",
	"4": "Odokwu",
	"5": "Chidi",
};

const Chat = () => {
	const router = useRouter();
	const { id } = useLocalSearchParams<{ id: string }>();
	const scrollViewRef = useRef<ScrollView>(null);
	const [messages, setMessages] = useState<Message[]>(mockMessages);
	const [draft, setDraft] = useState("");

	const displayName = useMemo(() => {
		if (!id) return "Conversation";
		return conversationNames[id] ?? `User ${id}`;
	}, [id]);

	useEffect(() => {
		const frame = requestAnimationFrame(() => {
			scrollViewRef.current?.scrollToEnd({ animated: false });
		});

		return () => cancelAnimationFrame(frame);
	}, []);

	const handleSend = useCallback(() => {
		const text = draft.trim();
		if (!text) return;

		const newMessage: Message = {
			id: `${Date.now()}`,
			text,
			time: new Date().toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit",
			}),
			fromMe: true,
		};

		setMessages((prev) => [...prev, newMessage]);
		setDraft("");

		requestAnimationFrame(() => {
			scrollViewRef.current?.scrollToEnd({ animated: true });
		});
	}, [draft]);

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

					<Text
						className='flex-1 text-[30px] font-semibold text-black'
						numberOfLines={1}>
						{displayName}
					</Text>

					<TouchableOpacity className='ml-3'>
						<Ionicons name='ellipsis-vertical' size={24} color='#111827' />
					</TouchableOpacity>
				</View>
			</View>

			<KeyboardAvoidingView
				className='flex-1'
				behavior={Platform.OS === "ios" ? "padding" : "height"}
				keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}>
				<ScrollView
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
								<Text className='text-[11px] text-gray-500 mt-1 text-right'>
									{msg.time}
								</Text>
							</View>
						</View>
					))}
				</ScrollView>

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
							onSubmitEditing={handleSend}
							blurOnSubmit={false}
						/>
						<TouchableOpacity onPress={handleSend} className='ml-2'>
							<Ionicons name='send' size={20} color='#075E54' />
						</TouchableOpacity>
					</View>
				</View>
			</KeyboardAvoidingView>
		</View>
	);
};

export default Chat;

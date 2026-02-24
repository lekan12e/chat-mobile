/** @format */

import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
	Image,
	Modal,
	Pressable,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from "react-native";

export default function Settings() {
	const [passwordModal, setPasswordModal] = useState(false);
	const [oldPassword, setOldPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");

	return (
		<View className='flex-1 bg-white px-5 pt-14'>
			{/* HEADER */}
			<Text className='text-3xl font-bold text-black mb-8'>Settings</Text>

			{/* PROFILE */}
			<View className='items-center mb-8'>
				<View className='relative'>
					<Image
						source={{
							uri: "https://api.dicebear.com/7.x/adventurer/png?seed=lekan",
						}}
						className='w-24 h-24 rounded-full'
					/>
					<TouchableOpacity className='absolute bottom-0 right-0 bg-[#075E54] w-7 h-7 rounded-full items-center justify-center'>
						<Ionicons name='pencil' size={14} color='white' />
					</TouchableOpacity>
				</View>

				<Text className='mt-4 text-lg font-semibold text-black'>lekan12e</Text>

				<Text className='text-gray-500 text-sm'>
					oyeniranolalekan6@gmail.com
				</Text>
			</View>

			{/* INFO CARD */}
			<View className='bg-gray-50 rounded-2xl p-5 mb-6'>
				<TouchableOpacity
					onPress={() => setPasswordModal(true)}
					className='bg-[#E6F4F1] py-3 rounded-xl items-center'>
					<Text className='text-[#075E54] font-semibold'>Change Password</Text>
				</TouchableOpacity>
			</View>

			{/* LOGOUT */}
			<TouchableOpacity className='bg-red-500 py-4 rounded-xl items-center'>
				<Text className='text-white font-semibold'>Logout</Text>
			</TouchableOpacity>

			{/* PASSWORD MODAL */}
			<Modal visible={passwordModal} transparent animationType='fade'>
				<View className='flex-1 bg-black/40 justify-center px-6'>
					<View className='bg-white rounded-2xl p-6'>
						<Text className='text-lg font-bold text-black mb-5'>
							Change Password
						</Text>

						{/* Old Password */}
						<TextInput
							placeholder='Old Password'
							secureTextEntry
							value={oldPassword}
							onChangeText={setOldPassword}
							className='border border-gray-300 rounded-xl px-4 py-3 mb-4'
						/>

						{/* New Password */}
						<TextInput
							placeholder='New Password'
							secureTextEntry
							value={newPassword}
							onChangeText={setNewPassword}
							className='border border-gray-300 rounded-xl px-4 py-3 mb-6'
						/>

						<View className='flex-row justify-end space-x-4'>
							<Pressable onPress={() => setPasswordModal(false)}>
								<Text className='text-gray-500'>Cancel</Text>
							</Pressable>

							<Pressable
								onPress={() => {
									// TODO: connect to backend
									setPasswordModal(false);
								}}
								className='bg-[#075E54] px-5 py-2 rounded-xl'>
								<Text className='text-white font-semibold'>Update</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
}

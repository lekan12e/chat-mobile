/** @format */

import { useAuth } from "@/context/AuthContext";
import authService from "@/services/authService";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
	ActivityIndicator,
	Image,
	Modal,
	Pressable,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from "react-native";

const getUpdatedUsername = (response: unknown) => {
	if (!response || typeof response !== "object") return undefined;
	const payload = response as {
		user?: { username?: string };
		data?: { user?: { username?: string } };
	};
	return payload.user?.username ?? payload.data?.user?.username;
};

export default function Settings() {
	const { signOut, username: authUsername, email: authEmail, updateProfile } =
		useAuth();
	const router = useRouter();
	const initialUsername = authUsername ?? "User";
	const displayEmail = authEmail ?? "No email";

	const [username, setUsername] = React.useState(initialUsername);
	const [isEditingUsername, setIsEditingUsername] = React.useState(false);
	const [usernameDraft, setUsernameDraft] = React.useState(initialUsername);
	const [isSavingUsername, setIsSavingUsername] = React.useState(false);
	const [usernameError, setUsernameError] = React.useState("");

	const [passwordModal, setPasswordModal] = React.useState(false);
	const [oldPassword, setOldPassword] = React.useState("");
	const [newPassword, setNewPassword] = React.useState("");
	const [passwordError, setPasswordError] = React.useState("");
	const [isUpdatingPassword, setIsUpdatingPassword] = React.useState(false);

	const normalizedUsernameDraft = usernameDraft.trim();
	const canSaveUsername =
		isEditingUsername &&
		Boolean(normalizedUsernameDraft) &&
		normalizedUsernameDraft !== username;

	React.useEffect(() => {
		const nextUsername = authUsername ?? "User";
		setUsername(nextUsername);
		setUsernameDraft(nextUsername);
	}, [authUsername]);

	const onLogout = async () => {
		await signOut();
		router.replace("/(auth)/signin");
	};

	const onSaveUsername = async () => {
		if (!canSaveUsername) return;
		try {
			setIsSavingUsername(true);
			setUsernameError("");
			const response = await authService.updateUserData({
				username: normalizedUsernameDraft,
			});
			const nextUsername =
				getUpdatedUsername(response) ?? normalizedUsernameDraft;
			setUsername(nextUsername);
			setUsernameDraft(nextUsername);
			await updateProfile({ username: nextUsername });
			setIsEditingUsername(false);
		} catch (err: unknown) {
			const maybeError = err as { response?: { data?: { message?: string } } };
			setUsernameError(
				maybeError?.response?.data?.message ?? "Failed to update username.",
			);
		} finally {
			setIsSavingUsername(false);
		}
	};

	const onUpdatePassword = async () => {
		if (!oldPassword.trim() || !newPassword.trim()) {
			setPasswordError("Enter both old and new password.");
			return;
		}
		try {
			setIsUpdatingPassword(true);
			setPasswordError("");
			const response = await authService.updatePassword({
				oldPassword: oldPassword.trim(),
				newPassword: newPassword.trim(),
			});
			if (response.success === false) {
				setPasswordError(response.message ?? "Unable to update password.");
				return;
			}
			setPasswordModal(false);
			setOldPassword("");
			setNewPassword("");
		} catch (err: unknown) {
			const maybeError = err as { response?: { data?: { message?: string } } };
			setPasswordError(
				maybeError?.response?.data?.message ?? "Failed to update password.",
			);
		} finally {
			setIsUpdatingPassword(false);
		}
	};

	return (
		<View className='flex-1 bg-white px-5 pt-14'>
			{/* HEADER */}
			<Text className='text-3xl font-bold text-black mb-8'>Settings</Text>

			{/* PROFILE */}
			<View className='items-center mb-8'>
				<View className='relative'>
					<Image
						source={{
							uri: `https://api.dicebear.com/7.x/adventurer/png?seed=${username.toLowerCase()}`,
						}}
						className='w-24 h-24 rounded-full'
					/>
					<TouchableOpacity
						onPress={() => setIsEditingUsername(true)}
						className='absolute bottom-0 right-0 bg-brand w-7 h-7 rounded-full items-center justify-center'>
						<Ionicons name='pencil' size={14} color='white' />
					</TouchableOpacity>
				</View>

				<View className='mt-4 w-full px-4'>
					<View className='flex-row items-center'>
						<TouchableOpacity
							onPress={() => setIsEditingUsername((prev) => !prev)}
							className='mr-2'>
							<Ionicons name='pencil' size={18} color='#075E54' />
						</TouchableOpacity>
						{isEditingUsername ?
							<TextInput
								value={usernameDraft}
								onChangeText={setUsernameDraft}
								autoCapitalize='none'
								className='flex-1 border border-gray-300 rounded-xl px-3 py-2 text-black'
							/>
						:	<Text className='text-lg font-semibold text-black'>
								{username}
							</Text>
						}
					</View>

					{canSaveUsername ?
						<TouchableOpacity
							onPress={() => void onSaveUsername()}
							disabled={isSavingUsername}
							className='self-start mt-3 bg-brand px-4 py-2 rounded-xl'>
							{isSavingUsername ?
								<ActivityIndicator size='small' color='#FFFFFF' />
							:	<Text className='text-white font-semibold'>Save</Text>}
						</TouchableOpacity>
					:	null}

					{usernameError ?
						<Text className='text-red-500 text-sm mt-2'>{usernameError}</Text>
					:	null}
				</View>

				<Text className='text-gray-500 text-sm mt-2'>{displayEmail}</Text>
			</View>

			{/* INFO CARD */}
			<View className='bg-gray-50 rounded-2xl p-5 mb-6'>
				<TouchableOpacity
					onPress={() => setPasswordModal(true)}
					className='bg-brand-light py-3 rounded-xl items-center'>
					<Text className='text-brand font-semibold'>Change Password</Text>
				</TouchableOpacity>
			</View>

			{/* LOGOUT */}
			<TouchableOpacity
				onPress={onLogout}
				className='bg-red-500 py-4 rounded-xl items-center'>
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
							className='border border-gray-300 rounded-xl px-4 py-3 mb-4'
						/>

						{passwordError ?
							<Text className='text-red-500 text-sm mb-3'>{passwordError}</Text>
						:	null}

						<View className='flex-row justify-end items-center'>
							<Pressable
								onPress={() => {
									setPasswordModal(false);
									setPasswordError("");
								}}
								className='px-4 py-2 mr-3'>
								<Text className='text-gray-500'>Cancel</Text>
							</Pressable>

							<Pressable
								onPress={() => void onUpdatePassword()}
								disabled={isUpdatingPassword}
								className='bg-brand px-5 py-2 rounded-xl min-w-24 items-center'>
								{isUpdatingPassword ?
									<ActivityIndicator size='small' color='#FFFFFF' />
								:	<Text className='text-white font-semibold'>Update</Text>}
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
}

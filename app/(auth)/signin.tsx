/** @format */

import authService, { type LoginRequest } from "@/services/authService";
import { Link, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";

const getApiErrorMessage = (err: unknown, fallback: string) => {
	const maybeError = err as { response?: { data?: { message?: string } } };
	return maybeError?.response?.data?.message ?? fallback;
};

const Signin = () => {
	const router = useRouter();
	const [form, setForm] = React.useState<LoginRequest>({
		email: "",
		password: "",
	});
	const [error, setError] = React.useState("");
	const [isSubmitting, setIsSubmitting] = React.useState(false);

	const onLogin = async () => {
		try {
			setIsSubmitting(true);
			setError("");

			const response = await authService.login(form);
			const token = response.token ?? response.data?.token;

			if (token) {
				await SecureStore.setItemAsync("token", token);
				router.replace("/(tabs)/chats");
				return;
			}

			setError(response.message ?? "Login failed. Please try again.");
		} catch (err: unknown) {
			setError(getApiErrorMessage(err, "Unable to login. Please try again."));
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<View className='flex-1 bg-white px-5 pt-16'>
			<Text className='text-3xl font-bold text-black'>Welcome Back</Text>
			<Text className='text-gray-500 mt-2 mb-8'>
				Sign in to continue chatting.
			</Text>

			<View className='gap-y-4'>
				<TextInput
					placeholder='Email'
					autoCapitalize='none'
					keyboardType='email-address'
					value={form.email}
					onChangeText={(email) => setForm((prev) => ({ ...prev, email }))}
					className='border border-gray-300 rounded-xl px-4 py-3 text-black'
				/>

				<TextInput
					placeholder='Password'
					secureTextEntry
					value={form.password}
					onChangeText={(password) =>
						setForm((prev) => ({ ...prev, password }))
					}
					className='border border-gray-300 rounded-xl px-4 py-3 text-black'
				/>
			</View>

			{error ? <Text className='text-red-500 mt-3'>{error}</Text> : null}

			<Pressable
				onPress={onLogin}
				disabled={isSubmitting}
				className='bg-brand py-4 rounded-xl items-center mt-6'>
				<Text className='text-white font-semibold'>
					{isSubmitting ? "Signing In..." : "Sign In"}
				</Text>
			</Pressable>

			<View className='flex-row justify-center mt-6'>
				<Text className='text-gray-500'>Don&apos;t have an account? </Text>
				<Link href='/(auth)/signup' className='text-brand font-semibold'>
					Register
				</Link>
			</View>
		</View>
	);
};

export default Signin;

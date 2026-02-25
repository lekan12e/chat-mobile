/** @format */

import authService, { type RegisterRequest } from "@/services/authService";
import { Link, useRouter } from "expo-router";
import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";

const getApiErrorMessage = (err: unknown, fallback: string) => {
	const maybeError = err as { response?: { data?: { message?: string } } };
	return maybeError?.response?.data?.message ?? fallback;
};

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const Signup = () => {
	const router = useRouter();
	const [form, setForm] = React.useState<RegisterRequest>({
		username: "",
		email: "",
		password: "",
	});
	const [error, setError] = React.useState("");
	const [isSubmitting, setIsSubmitting] = React.useState(false);

	const onRegister = async () => {
		const normalizedEmail = form.email.trim().toLowerCase();
		const normalizedUsername = form.username.trim();

		if (!normalizedUsername) {
			setError("Username is required.");
			return;
		}

		if (!isValidEmail(normalizedEmail)) {
			setError("Enter a valid email address.");
			return;
		}

		if (!form.password.trim()) {
			setError("Password is required.");
			return;
		}

		try {
			setIsSubmitting(true);
			setError("");
			const response = await authService.register({
				username: normalizedUsername,
				email: normalizedEmail,
				password: form.password,
			});

			if (response.success === false) {
				setError(response.message ?? "Registration failed. Please try again.");
				return;
			}

			router.replace("/(auth)/signin");
		} catch (err: unknown) {
			setError(
				getApiErrorMessage(err, "Unable to register right now. Please try again."),
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<View className='flex-1 bg-white px-5 pt-16'>
			<Text className='text-3xl font-bold text-black'>Create Account</Text>
			<Text className='text-gray-500 mt-2 mb-8'>
				Register to start chatting with your friends.
			</Text>

			<View className='gap-y-4'>
				<TextInput
					placeholder='Username'
					autoCapitalize='none'
					value={form.username}
					onChangeText={(username) => setForm((prev) => ({ ...prev, username }))}
					className='border border-gray-300 rounded-xl px-4 py-3 text-black'
				/>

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
				onPress={onRegister}
				disabled={isSubmitting}
				className='bg-brand py-4 rounded-xl items-center mt-6'>
				<Text className='text-white font-semibold'>
					{isSubmitting ? "Creating Account..." : "Create Account"}
				</Text>
			</Pressable>

			<View className='flex-row justify-center mt-6'>
				<Text className='text-gray-500'>Already have an account? </Text>
				<Link href='/(auth)/signin' className='text-brand font-semibold'>
					Sign In
				</Link>
			</View>
		</View>
	);
};

export default Signup;

/** @format */

import AuthLoadingScreen from "@/components/AuthLoadingScreen";
import { useAuth } from "@/context/AuthContext";
import authService, { type LoginRequest } from "@/services/authService";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";

const getApiErrorMessage = (err: unknown, fallback: string) => {
	const maybeError = err as { response?: { data?: { message?: string } } };
	return maybeError?.response?.data?.message ?? fallback;
};

const isValidEmail = (email: string) =>
	/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const getAuthUserId = (response: {
	user?: { _id?: string; id?: string };
	data?: { user?: { _id?: string; id?: string } };
}) => {
	return (
		response.user?._id ??
		response.user?.id ??
		response.data?.user?._id ??
		response.data?.user?.id ??
		null
	);
};

const Signin = () => {
	const { signIn } = useAuth();
	const [form, setForm] = React.useState<LoginRequest>({
		email: "",
		password: "",
	});
	const [error, setError] = React.useState("");
	const [isSubmitting, setIsSubmitting] = React.useState(false);
	const [showSuccessToast, setShowSuccessToast] = React.useState(false);
	const authTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

	React.useEffect(() => {
		return () => {
			if (authTimerRef.current) {
				clearTimeout(authTimerRef.current);
			}
		};
	}, []);

	const onLogin = async () => {
		const normalizedEmail = form.email.trim().toLowerCase();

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

			const response = await authService.login({
				email: normalizedEmail,
				password: form.password,
			});
			const token = response.token ?? response.data?.token;
			const authUserId = getAuthUserId(response);

			if (token) {
				setShowSuccessToast(true);
				authTimerRef.current = setTimeout(() => {
					void signIn(token, authUserId);
				}, 900);
				return;
			}

			setError(response.message ?? "Login failed. Please try again.");
		} catch (err: unknown) {
			setError(getApiErrorMessage(err, "Unable to login. Please try again."));
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isSubmitting) {
		return <AuthLoadingScreen message='Signing you in...' />;
	}

	return (
		<View className='flex-1 bg-white px-5 pt-16'>
			{showSuccessToast ?
				<View className='absolute top-12 left-5 right-5 bg-brand rounded-2xl px-4 py-3 flex-row items-center z-10 shadow-lg'>
					<Ionicons name='checkmark-circle' size={18} color='white' />
					<Text className='text-white font-semibold ml-2'>
						Login successful. Redirecting...
					</Text>
				</View>
			:	null}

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

			{error ?
				<Text className='text-red-500 mt-3'>{error}</Text>
			:	null}

			<Pressable
				onPress={onLogin}
				disabled={isSubmitting || showSuccessToast}
				className='bg-brand py-4 rounded-xl items-center mt-6 disabled:opacity-70'>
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

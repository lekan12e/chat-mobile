/** @format */

import AuthLoadingScreen from "@/components/AuthLoadingScreen";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

const Index = () => {
	const { isAuthenticated, isLoading } = useAuth();
	const router = useRouter();

	React.useEffect(() => {
		if (isLoading) return;

		if (isAuthenticated) {
			router.replace("/(tabs)/chats");
			return;
		}

		router.replace("/(auth)/signin");
	}, [isAuthenticated, isLoading, router]);

	if (isLoading) {
		return <AuthLoadingScreen message='Checking your account...' />;
	}

	return <View className='flex-1 bg-white' />;
};

export default Index;

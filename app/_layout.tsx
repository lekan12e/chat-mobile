/** @format */

import AuthLoadingScreen from "@/components/AuthLoadingScreen";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { SocketProvider } from "@/context/SocketContext";
import { Stack, useRootNavigationState, useRouter, useSegments } from "expo-router";
import React from "react";
import { StatusBar } from "react-native";
import "./global.css";

const RootNavigator = () => {
	const { isAuthenticated, isLoading } = useAuth();
	const segments = useSegments();
	const router = useRouter();
	const navigationState = useRootNavigationState();

	React.useEffect(() => {
		if (!navigationState?.key || isLoading) return;

		const currentRootSegment = segments[0];
		const isAuthRoute = currentRootSegment === "(auth)";
		const isProtectedRoute =
			currentRootSegment === "(tabs)" || currentRootSegment === "chat";

		if (!isAuthenticated && isProtectedRoute) {
			router.replace("/(auth)/signin");
			return;
		}

		if (isAuthenticated && isAuthRoute) {
			router.replace("/(tabs)/chats");
		}
	}, [isAuthenticated, isLoading, navigationState?.key, router, segments]);

	if (isLoading) {
		return <AuthLoadingScreen />;
	}

	return (
		<Stack>
			<Stack.Screen name='(tabs)' options={{ headerShown: false }} />
			<Stack.Screen name='(auth)' options={{ headerShown: false }} />
			<Stack.Screen name='chat/[id]' options={{ headerShown: false }} />
		</Stack>
	);
};

export default function RootLayout() {
	return (
		<>
			<StatusBar hidden />
			<AuthProvider>
				<SocketProvider>
					<RootNavigator />
				</SocketProvider>
			</AuthProvider>
		</>
	);
}

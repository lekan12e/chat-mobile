/** @format */

import React from "react";
import { ActivityIndicator, Text, View } from "react-native";

interface AuthLoadingScreenProps {
	message?: string;
}

const AuthLoadingScreen = ({
	message = "Authenticating your session...",
}: AuthLoadingScreenProps) => {
	return (
		<View className='flex-1 bg-white items-center justify-center px-8'>
			<View className='w-20 h-20 rounded-full bg-brand-light items-center justify-center mb-5'>
				<View className='w-12 h-12 rounded-full bg-brand items-center justify-center'>
					<ActivityIndicator size='small' color='white' />
				</View>
			</View>

			<Text className='text-black text-lg font-semibold'>Please wait</Text>
			<Text className='text-gray-500 text-center mt-2'>{message}</Text>
		</View>
	);
};

export default AuthLoadingScreen;


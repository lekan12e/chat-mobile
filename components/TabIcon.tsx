/** @format */

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

interface TabIconProps {
	focused?: boolean;
	icon: string;
	title: string;
}

const TabIcon = ({ focused, icon, title }: TabIconProps) => {
	return (
		<View className='w-20 items-center justify-center flex-col'>
			<Ionicons
				name={icon as any}
				size={22}
				color={focused ? "#075E54" : "#8E8E93"}
			/>

			<Text
				numberOfLines={1}
				className={`text-[11px] mt-1 ${
					focused ? "text-[#075E54] font-semibold" : "text-gray-400 font-normal"
				}`}>
				{title}
			</Text>
		</View>
	);
};

export default TabIcon;

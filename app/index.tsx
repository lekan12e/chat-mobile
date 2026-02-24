/** @format */

import { Link } from "expo-router";
import React from "react";
import { View } from "react-native";

const index = () => {
	return (
		<View>
			<Link href='/(tabs)/chats'>Go to Chats</Link>
			<Link href='/(tabs)/settings'>Go to settings</Link>
		</View>
	);
};

export default index;

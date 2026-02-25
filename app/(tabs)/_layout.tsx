/** @format */

import TabIcon from "@/components/TabIcon";
import { Tabs } from "expo-router";
import React from "react";

const Layout = () => {
	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarShowLabel: false,
				sceneStyle: {
					backgroundColor: "#FFFFFF",
				},

				tabBarStyle: {
					backgroundColor: "#FFFFFF",
					height: 68,
					paddingTop: 6,
					paddingBottom: 8,
					borderTopWidth: 0.5,
					borderTopColor: "#E5E5E5",
				},
			}}>
			<Tabs.Screen
				name='chats'
				options={{
					href: "/(tabs)/chats",
					tabBarIcon: ({ focused }) => (
						<TabIcon
							focused={focused}
							icon={focused ? "chatbubble" : "chatbubble-outline"}
							title='Chats'
						/>
					),
				}}
			/>

			<Tabs.Screen
				name='settings'
				options={{
					href: "/(tabs)/settings",
					tabBarIcon: ({ focused }) => (
						<TabIcon
							focused={focused}
							icon={focused ? "settings" : "settings-outline"}
							title='Settings'
						/>
					),
				}}
			/>
		</Tabs>
	);
};

export default Layout;

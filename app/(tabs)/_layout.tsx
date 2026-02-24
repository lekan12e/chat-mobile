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

				tabBarStyle: {
					backgroundColor: "#FFFFFF",
					height: 70,
					borderTopWidth: 0.5,
					borderTopColor: "#E5E5E5",
					justifyContent: "center",
					alignItems: "center",
				},

				tabBarItemStyle: {
					justifyContent: "center",
					alignItems: "center",
					overflow: "hidden",
					marginTop: 14,
				},
			}}>
			<Tabs.Screen
				name='chats'
				options={{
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

/**
 * @format
 * @type {import('tailwindcss').Config}
 */

module.exports = {
	// NOTE: Update this to include the paths to all files that contain Nativewind classes.
	content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
	presets: [require("nativewind/preset")],
	theme: {
		extend: {
			colors: {
				brand: {
					DEFAULT: "#075E54",
					light: "#E6F4F1",
				},
				neutral: {
					muted: "#8E8E93",
				},
				primary: "#bbf7d0",
			},
		},
	},
	plugins: [],
};

/** @format */

type UnauthorizedHandler = () => void | Promise<void>;

let onUnauthorized: UnauthorizedHandler | null = null;
let isHandlingUnauthorized = false;

export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null) => {
	onUnauthorized = handler;
};

export const triggerUnauthorized = () => {
	if (!onUnauthorized || isHandlingUnauthorized) return;
	isHandlingUnauthorized = true;

	Promise.resolve(onUnauthorized()).finally(() => {
		isHandlingUnauthorized = false;
	});
};


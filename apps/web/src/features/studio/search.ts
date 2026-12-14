/** Studio state in the URL: ?tab=brief&device=mobile. */
export const CANVAS_TABS = ['screens', 'brief'] as const;
export type CanvasTab = (typeof CANVAS_TABS)[number];

export const DEVICES = ['desktop', 'tablet', 'mobile'] as const;
export type Device = (typeof DEVICES)[number];

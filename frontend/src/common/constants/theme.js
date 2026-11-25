export const colors = {
  // Primary
  primary: "#1f93ff",
  primaryHover: "#0077e6",
  primaryLight: "rgba(31, 147, 255, 0.1)",
  primaryBorder: "rgba(31, 147, 255, 0.2)",

  // Text
  text: "#111827",
  textSecondary: "#6b7280",
  textMuted: "#9ca3af",

  // Background
  background: "#f9fafb",
  backgroundWhite: "#ffffff",
  backgroundHover: "#f3f4f6",

  // Border
  border: "#e5e7eb",
  borderLight: "#f3f4f6",

  // Status Colors
  success: "#059669",
  successLight: "rgba(16, 185, 129, 0.1)",
  successBorder: "rgba(16, 185, 129, 0.2)",

  warning: "#d97706",
  warningLight: "rgba(245, 158, 11, 0.1)",
  warningBorder: "rgba(245, 158, 11, 0.2)",

  error: "#dc2626",
  errorLight: "rgba(239, 68, 68, 0.1)",
  errorBorder: "rgba(239, 68, 68, 0.2)",

  info: "#2563eb",
  infoLight: "rgba(59, 130, 246, 0.1)",
  infoBorder: "rgba(59, 130, 246, 0.2)",

  // Sidebar
  sidebarBg: "#1a1d21",
  sidebarText: "#9ca3af",
  sidebarTextHover: "#ffffff",
  sidebarActive: "rgba(31, 147, 255, 0.15)",
};

export const typography = {
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",

  // Font sizes
  fontSizeXs: "11px",
  fontSizeSm: "12px",
  fontSizeMd: "13px",
  fontSizeBase: "14px",
  fontSizeLg: "16px",
  fontSizeXl: "18px",
  fontSize2xl: "20px",
  fontSize3xl: "24px",
  fontSize4xl: "32px",

  // Font weights
  fontWeightNormal: 400,
  fontWeightMedium: 500,
  fontWeightSemibold: 600,
  fontWeightBold: 700,

  // Line heights
  lineHeightTight: 1.25,
  lineHeightNormal: 1.5,
  lineHeightRelaxed: 1.625,
};

export const spacing = {
  xs: "4px",
  sm: "8px",
  md: "12px",
  lg: "16px",
  xl: "24px",
  xxl: "32px",
  xxxl: "48px",
};

export const borderRadius = {
  sm: "4px",
  md: "6px",
  lg: "8px",
  xl: "12px",
  full: "9999px",
};

export const shadows = {
  sm: "0 1px 2px rgba(0, 0, 0, 0.05)",
  md: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
  lg: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
  xl: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
};

export const transitions = {
  fast: "0.15s ease",
  normal: "0.2s ease",
  slow: "0.3s ease",
};

export const zIndex = {
  dropdown: 1000,
  sticky: 1020,
  fixed: 1030,
  modal: 1050,
  popover: 1060,
  tooltip: 1070,
  toast: 1080,
};

const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  transitions,
  zIndex,
};

export default theme;

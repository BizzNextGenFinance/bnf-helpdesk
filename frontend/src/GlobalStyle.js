import { createGlobalStyle } from "styled-components";

export const Breakpoints = {
  mobile: "480px",
  tablet: "768px",
  desktop: "1024px",
  wide: "1280px",
};

export const GlobalStyle = createGlobalStyle`
  :root {
    /* ========== COLORS ========== */

    /* Background */
    --Color-Background-Root: #f5f7fb;
    --Color-Background-Default: #ffffff;
    --Color-Background-Subtle: #f9fafb;
    --Color-Background-Bold: #1a1c1b;
    --Color-Background-Hover: #f3f4f6;

    /* Text */
    --Color-Text-Default: #1a1c1b;
    --Color-Text-Bold: #111827;
    --Color-Text-Subtle: #6b7280;
    --Color-Text-Muted: #9ca3af;
    --Color-Text-Inverse: #ffffff;

    /* Action/Primary */
    --Color-Action-Primary: #1F93FF;
    --Color-Action-Primary-Hover: #1a7fd9;
    --Color-Action-Primary-Active: #1668b3;
    --Color-Action-Primary-Light: rgba(31, 147, 255, 0.1);
    --Color-Action-Primary-Border: rgba(31, 147, 255, 0.2);

    /* Secondary */
    --Color-Action-Secondary: #f3f4f6;
    --Color-Action-Secondary-Hover: #e5e7eb;
    --Color-Action-Secondary-Active: #d1d5db;

    /* Danger */
    --Color-Action-Danger: #ef4444;
    --Color-Action-Danger-Hover: #dc2626;
    --Color-Action-Danger-Active: #b91c1c;
    --Color-Action-Danger-Light: rgba(239, 68, 68, 0.1);
    --Color-Action-Danger-Border: rgba(239, 68, 68, 0.2);

    /* Success */
    --Color-Status-Success: #059669;
    --Color-Status-Success-Light: rgba(16, 185, 129, 0.1);
    --Color-Status-Success-Border: rgba(16, 185, 129, 0.2);

    /* Warning */
    --Color-Status-Warning: #d97706;
    --Color-Status-Warning-Light: rgba(245, 158, 11, 0.1);
    --Color-Status-Warning-Border: rgba(245, 158, 11, 0.2);

    /* Info */
    --Color-Status-Info: #2563eb;
    --Color-Status-Info-Light: rgba(59, 130, 246, 0.1);
    --Color-Status-Info-Border: rgba(59, 130, 246, 0.2);

    /* Channel Colors */
    --Color-Channel-WhatsApp: #25D366;

    /* Border */
    --Color-Border-Default: #e5e7eb;
    --Color-Border-Subtle: #f3f4f6;
    --Color-Border-Bold: #d1d5db;

    /* Overlay */
    --Color-Overlay: rgba(0, 0, 0, 0.5);
    --Color-Overlay-Light: rgba(255, 255, 255, 0.2);

    /* Row/List Hover */
    --Color-Row-Hover: rgba(0, 0, 0, 0.02);

    /* ========== TYPOGRAPHY ========== */

    --Font-Family-Primary: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    --Font-Family-Mono: 'IBM Plex Mono', monospace;

    /* Font Sizes */
    --Font-Size-XS: 10px;
    --Font-Size-SM: 12px;
    --Font-Size-Base: 14px;
    --Font-Size-MD: 16px;
    --Font-Size-LG: 18px;
    --Font-Size-XL: 20px;
    --Font-Size-2XL: 24px;
    --Font-Size-3XL: 30px;
    --Font-Size-4XL: 36px;

    /* Font Weights */
    --Font-Weight-Regular: 400;
    --Font-Weight-Medium: 500;
    --Font-Weight-Semibold: 600;
    --Font-Weight-Bold: 700;

    /* Line Heights */
    --Line-Height-Tight: 1.2;
    --Line-Height-Normal: 1.5;
    --Line-Height-Relaxed: 1.65;

    /* ========== SPACING ========== */

    --Space-1: 4px;
    --Space-2: 8px;
    --Space-3: 12px;
    --Space-4: 16px;
    --Space-5: 20px;
    --Space-6: 24px;
    --Space-8: 32px;
    --Space-10: 40px;
    --Space-12: 48px;
    --Space-16: 64px;

    /* ========== BORDER RADIUS ========== */

    --Radius-SM: 4px;
    --Radius-MD: 6px;
    --Radius-LG: 8px;
    --Radius-XL: 12px;
    --Radius-Full: 9999px;

    /* ========== SHADOWS ========== */

    --Shadow-SM: 0 1px 2px rgba(0, 0, 0, 0.05);
    --Shadow-MD: 0 4px 6px rgba(0, 0, 0, 0.1);
    --Shadow-LG: 0 10px 15px rgba(0, 0, 0, 0.1);
    --Shadow-XL: 0 20px 25px rgba(0, 0, 0, 0.15);

    /* ========== COMPONENT SPECIFIC ========== */

    /* Button Sizes */
    --Button-Height-SM: 32px;
    --Button-Height-MD: 40px;
    --Button-Height-LG: 48px;

    --Button-Padding-SM: 12px;
    --Button-Padding-MD: 16px;
    --Button-Padding-LG: 24px;

    /* Input */
    --Input-Height: 40px;
    --Input-Padding: 12px;
    --Input-Icon-Gap: 8px;

    /* Sidebar */
    --Sidebar-Width: 240px;
    --Sidebar-Width-Collapsed: 64px;

    /* Header */
    --Header-Height: 64px;
  }

  /* Base Styles */
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html, body {
    font-family: var(--Font-Family-Primary);
    font-size: var(--Font-Size-Base);
    line-height: var(--Line-Height-Normal);
    color: var(--Color-Text-Default);
    background-color: var(--Color-Background-Root);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  #root {
    min-height: 100vh;
  }

  a {
    color: var(--Color-Action-Primary);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  button {
    font-family: inherit;
    cursor: pointer;
  }

  input, textarea, select {
    font-family: inherit;
  }

  /* Scrollbar */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  ::-webkit-scrollbar-track {
    background: var(--Color-Border-Subtle);
  }

  ::-webkit-scrollbar-thumb {
    background: var(--Color-Border-Bold);
    border-radius: var(--Radius-SM);
  }

  ::-webkit-scrollbar-thumb:hover {
    background: var(--Color-Text-Muted);
  }

  /* Animations */
  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes shimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }

  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
`;

export default GlobalStyle;

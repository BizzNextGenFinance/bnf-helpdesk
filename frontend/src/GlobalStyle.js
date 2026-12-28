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
    /*
     * Simplified palette: Primary + Neutral + 3 Semantic colors
     * Use semantic colors (success/warning/danger) ONLY for status indicators
     */

    /* ===== NEUTRAL SCALE ===== */
    --Color-Neutral-0: #ffffff;
    --Color-Neutral-50: #f9fafb;
    --Color-Neutral-100: #f3f4f6;
    --Color-Neutral-200: #e5e7eb;
    --Color-Neutral-300: #d1d5db;
    --Color-Neutral-400: #9ca3af;
    --Color-Neutral-500: #6b7280;
    --Color-Neutral-600: #4b5563;
    --Color-Neutral-700: #374151;
    --Color-Neutral-800: #1f2937;
    --Color-Neutral-900: #111827;

    /* ===== PRIMARY (Main Brand/Action - BNF Teal) ===== */
    --Color-Primary: #28444e;
    --Color-Primary-Hover: #1e353d;
    --Color-Primary-Active: #162830;
    --Color-Primary-Light: rgba(40, 68, 78, 0.1);
    --Color-Primary-Border: rgba(40, 68, 78, 0.25);

    /* ===== SEMANTIC COLORS (Status Only) ===== */
    /* Success - Green */
    --Color-Success: #059669;
    --Color-Success-Light: rgba(5, 150, 105, 0.1);
    --Color-Success-Border: rgba(5, 150, 105, 0.25);

    /* Warning - Amber */
    --Color-Warning: #d97706;
    --Color-Warning-Light: rgba(217, 119, 6, 0.1);
    --Color-Warning-Border: rgba(217, 119, 6, 0.25);

    /* Danger - Red */
    --Color-Danger: #dc2626;
    --Color-Danger-Hover: #b91c1c;
    --Color-Danger-Light: rgba(220, 38, 38, 0.1);
    --Color-Danger-Border: rgba(220, 38, 38, 0.25);

    /* ===== DERIVED/SEMANTIC MAPPINGS ===== */
    /* Background */
    --Color-Background-Root: var(--Color-Neutral-50);
    --Color-Background-Default: var(--Color-Neutral-0);
    --Color-Background-Subtle: var(--Color-Neutral-50);
    --Color-Background-Bold: var(--Color-Neutral-900);
    --Color-Background-Hover: var(--Color-Neutral-100);

    /* Text */
    --Color-Text-Default: var(--Color-Neutral-800);
    --Color-Text-Bold: var(--Color-Neutral-900);
    --Color-Text-Subtle: var(--Color-Neutral-500);
    --Color-Text-Muted: var(--Color-Neutral-400);
    --Color-Text-Inverse: var(--Color-Neutral-0);

    /* Action/Primary (aliases for backward compatibility) */
    --Color-Action-Primary: var(--Color-Primary);
    --Color-Action-Primary-Hover: var(--Color-Primary-Hover);
    --Color-Action-Primary-Active: var(--Color-Primary-Active);
    --Color-Action-Primary-Light: var(--Color-Primary-Light);
    --Color-Action-Primary-Border: var(--Color-Primary-Border);

    /* Secondary (uses neutral) */
    --Color-Action-Secondary: var(--Color-Neutral-100);
    --Color-Action-Secondary-Hover: var(--Color-Neutral-200);
    --Color-Action-Secondary-Active: var(--Color-Neutral-300);

    /* Danger (alias) */
    --Color-Action-Danger: var(--Color-Danger);
    --Color-Action-Danger-Hover: var(--Color-Danger-Hover);
    --Color-Action-Danger-Active: #991b1b;
    --Color-Action-Danger-Light: var(--Color-Danger-Light);
    --Color-Action-Danger-Border: var(--Color-Danger-Border);

    /* Status (aliases) */
    --Color-Status-Success: var(--Color-Success);
    --Color-Status-Success-Light: var(--Color-Success-Light);
    --Color-Status-Success-Border: var(--Color-Success-Border);

    --Color-Status-Warning: var(--Color-Warning);
    --Color-Status-Warning-Light: var(--Color-Warning-Light);
    --Color-Status-Warning-Border: var(--Color-Warning-Border);

    /* Info - Now uses Primary (no separate blue) */
    --Color-Status-Info: var(--Color-Primary);
    --Color-Status-Info-Light: var(--Color-Primary-Light);
    --Color-Status-Info-Border: var(--Color-Primary-Border);

    /* Error (alias for Danger - used in status contexts) */
    --Color-Status-Error: var(--Color-Danger);
    --Color-Status-Error-Light: var(--Color-Danger-Light);
    --Color-Status-Error-Border: var(--Color-Danger-Border);
    --Color-Status-Error-Text: var(--Color-Danger);

    /* Channel Colors (external brand colors - keep as-is) */
    --Color-Channel-WhatsApp: #25D366;

    /* Border */
    --Color-Border-Default: var(--Color-Neutral-200);
    --Color-Border-Subtle: var(--Color-Neutral-100);
    --Color-Border-Bold: var(--Color-Neutral-300);
    --Color-Border-Focus: var(--Color-Primary);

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

    /* ========== TRANSITIONS ========== */

    --Transition-Fast: 150ms ease;
    --Transition-Normal: 200ms ease;
    --Transition-Slow: 300ms ease;

    /* ========== FOCUS RING ========== */

    --Focus-Ring: 0 0 0 2px var(--Color-Background-Default), 0 0 0 4px var(--Color-Action-Primary);
    --Focus-Ring-Danger: 0 0 0 2px var(--Color-Background-Default), 0 0 0 4px var(--Color-Action-Danger);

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

    /* Card */
    --Card-Padding: 24px;
    --Card-Radius: var(--Radius-LG);

    /* Table */
    --Table-Row-Height: 52px;
    --Table-Header-Height: 44px;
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
    transition: color var(--Transition-Fast);

    &:hover {
      color: var(--Color-Action-Primary-Hover);
    }
  }

  button {
    font-family: inherit;
    cursor: pointer;
    transition: all var(--Transition-Fast);
  }

  input, textarea, select {
    font-family: inherit;
    transition: border-color var(--Transition-Fast), box-shadow var(--Transition-Fast);
  }

  /* Tabular numbers for data alignment */
  .tabular-nums {
    font-variant-numeric: tabular-nums;
  }

  /* Text truncation utility */
  .truncate {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Focus visible for keyboard navigation */
  :focus-visible {
    outline: none;
    box-shadow: var(--Focus-Ring);
  }

  /* Remove default focus for mouse users */
  :focus:not(:focus-visible) {
    outline: none;
    box-shadow: none;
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

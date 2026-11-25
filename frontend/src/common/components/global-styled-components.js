import styled, { css } from "styled-components";

// ========== REUSABLE STYLE OBJECTS ==========

// Badge/Tag variant styles (can be used for badges, tags, chips, etc.)
export const badgeVariantStyles = {
  default: css`
    background: var(--Color-Background-Hover);
    color: var(--Color-Text-Subtle);
    border: 1px solid var(--Color-Border-Default);
  `,
  primary: css`
    background: var(--Color-Action-Primary-Light);
    color: var(--Color-Action-Primary);
    border: 1px solid var(--Color-Action-Primary-Border);
  `,
  success: css`
    background: var(--Color-Status-Success-Light);
    color: var(--Color-Status-Success);
    border: 1px solid var(--Color-Status-Success-Border);
  `,
  warning: css`
    background: var(--Color-Status-Warning-Light);
    color: var(--Color-Status-Warning);
    border: 1px solid var(--Color-Status-Warning-Border);
  `,
  error: css`
    background: var(--Color-Action-Danger-Light);
    color: var(--Color-Action-Danger);
    border: 1px solid var(--Color-Action-Danger-Border);
  `,
  info: css`
    background: var(--Color-Status-Info-Light);
    color: var(--Color-Status-Info);
    border: 1px solid var(--Color-Status-Info-Border);
  `,
};

// Badge/Tag size styles
export const badgeSizeStyles = {
  sm: css`
    padding: 2px var(--Space-2);
    font-size: var(--Font-Size-XS);
  `,
  md: css`
    padding: var(--Space-1) 10px;
    font-size: var(--Font-Size-SM);
  `,
};

// Status dot colors (for indicators)
export const getStatusDotColor = (variant) => {
  switch (variant) {
    case "success": return "var(--Color-Status-Success)";
    case "warning": return "var(--Color-Status-Warning)";
    case "error": return "var(--Color-Action-Danger)";
    case "primary":
    case "info": return "var(--Color-Status-Info)";
    default: return "var(--Color-Text-Subtle)";
  }
};

// Get variant background color (for activity icons, toast backgrounds, etc.)
export const getVariantBgColor = (variant) => {
  switch (variant) {
    case "success": return "var(--Color-Status-Success-Light)";
    case "warning": return "var(--Color-Status-Warning-Light)";
    case "error": return "var(--Color-Action-Danger-Light)";
    case "info": return "var(--Color-Status-Info-Light)";
    default: return "var(--Color-Action-Primary-Light)";
  }
};

// Get variant foreground color
export const getVariantColor = (variant) => {
  switch (variant) {
    case "success": return "var(--Color-Status-Success)";
    case "warning": return "var(--Color-Status-Warning)";
    case "error": return "var(--Color-Action-Danger)";
    case "info": return "var(--Color-Status-Info)";
    default: return "var(--Color-Action-Primary)";
  }
};

// Button mode/variant styles
export const buttonModeStyles = {
  primary: css`
    background-color: var(--Color-Action-Primary);
    color: var(--Color-Text-Inverse);
    border: none;

    &:hover:not(:disabled) {
      background-color: var(--Color-Action-Primary-Hover);
    }
    &:active:not(:disabled) {
      background-color: var(--Color-Action-Primary-Active);
    }
  `,
  secondary: css`
    background-color: var(--Color-Action-Secondary);
    color: var(--Color-Text-Default);
    border: 1px solid var(--Color-Border-Default);

    &:hover:not(:disabled) {
      background-color: var(--Color-Action-Secondary-Hover);
    }
  `,
  danger: css`
    background-color: var(--Color-Action-Danger);
    color: var(--Color-Text-Inverse);
    border: none;

    &:hover:not(:disabled) {
      background-color: var(--Color-Action-Danger-Hover);
    }
  `,
  ghost: css`
    background-color: transparent;
    color: var(--Color-Action-Primary);
    border: none;

    &:hover:not(:disabled) {
      background-color: var(--Color-Background-Hover);
    }
  `,
  link: css`
    background-color: transparent;
    color: var(--Color-Action-Primary);
    border: none;
    padding: 0;

    &:hover:not(:disabled) {
      text-decoration: underline;
    }
  `,
};

// Button size styles
export const buttonSizeStyles = {
  sm: css`
    height: var(--Button-Height-SM);
    padding: 0 var(--Button-Padding-SM);
    font-size: var(--Font-Size-SM);
  `,
  md: css`
    height: var(--Button-Height-MD);
    padding: 0 var(--Button-Padding-MD);
    font-size: var(--Font-Size-Base);
  `,
  lg: css`
    height: var(--Button-Height-LG);
    padding: 0 var(--Button-Padding-LG);
    font-size: var(--Font-Size-MD);
  `,
};

// Disabled state styles (reusable)
export const disabledStyles = css`
  cursor: not-allowed;
  opacity: 0.6;
`;

// ========== TYPOGRAPHY ==========

// Headings
export const H1 = styled.h1`
  font-size: var(--Font-Size-4XL);
  font-weight: var(--Font-Weight-Bold);
  line-height: var(--Line-Height-Tight);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

export const H2 = styled.h2`
  font-size: var(--Font-Size-3XL);
  font-weight: var(--Font-Weight-Bold);
  line-height: var(--Line-Height-Tight);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

export const H3 = styled.h3`
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Semibold);
  line-height: var(--Line-Height-Tight);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

export const H4 = styled.h4`
  font-size: var(--Font-Size-XL);
  font-weight: var(--Font-Weight-Semibold);
  line-height: var(--Line-Height-Tight);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

export const H5 = styled.h5`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  line-height: var(--Line-Height-Tight);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

// Body Text
export const Body1 = styled.p`
  font-size: var(--Font-Size-MD);
  font-weight: var(--Font-Weight-Regular);
  line-height: var(--Line-Height-Normal);
  color: var(--Color-Text-Default);
  margin: 0;
`;

export const Body2 = styled.p`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Regular);
  line-height: var(--Line-Height-Normal);
  color: var(--Color-Text-Default);
  margin: 0;
`;

export const Body3 = styled.p`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Regular);
  line-height: var(--Line-Height-Normal);
  color: var(--Color-Text-Subtle);
  margin: 0;
`;

// Labels
export const Label = styled.label`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Default);
  display: block;
`;

export const Caption = styled.div`
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Regular);
  color: var(--Color-Text-Muted);
`;

// Helper/Error Text for forms
export const HelperText = styled.div`
  font-size: var(--Font-Size-SM);
  color: ${({ isError }) => (isError ? "var(--Color-Action-Danger)" : "var(--Color-Text-Subtle)")};
`;

// Card Title (smaller heading for card headers)
export const CardTitle = styled.h3`
  font-size: var(--Font-Size-MD);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

// Modal Title
export const ModalTitle = styled.h2`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

// ========== BUTTONS ==========

// Icon Button (for close buttons, action icons, etc.)
export const IconButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${({ size }) => size === "sm" ? "28px" : size === "lg" ? "40px" : "32px"};
  height: ${({ size }) => size === "sm" ? "28px" : size === "lg" ? "40px" : "32px"};
  border: none;
  background: transparent;
  color: var(--Color-Text-Subtle);
  border-radius: var(--Radius-MD);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover:not(:disabled) {
    background: ${({ variant }) =>
      variant === "danger" ? "var(--Color-Action-Danger-Light)" : "var(--Color-Background-Hover)"};
    color: ${({ variant }) =>
      variant === "danger" ? "var(--Color-Action-Danger)" : "var(--Color-Text-Bold)"};
  }

  &:disabled {
    ${disabledStyles}
  }
`;

// ========== PAGE LAYOUT ==========

// Page Header
export const PageHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--Space-6);
`;

// Page Title
export const PageTitle = styled.h1`
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

// Page Subtitle
export const PageSubtitle = styled.div`
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Subtle);
  margin: var(--Space-1) 0 0 0;
`;

// Page Header Content (wrapper for title + subtitle)
export const PageHeaderContent = styled.div``;

// Centered Container (for pages like NotFound, Unauthorized, etc.)
export const CenteredContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: ${({ fullHeight }) => fullHeight ? "100vh" : "60vh"};
  padding: var(--Space-6);
  text-align: center;
  background: ${({ background }) => background || "transparent"};
`;

// ========== COMMON LAYOUT ==========

export const FlexRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ gap }) => gap || "var(--Space-3)"};
`;

export const FlexColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ gap }) => gap || "var(--Space-3)"};
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: ${({ columns }) => columns || "1fr"};
  gap: ${({ gap }) => gap || "var(--Space-4)"};
`;

// ========== FORM ELEMENTS ==========

// Form Container
export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: var(--Space-4);
`;

// Form Row (for side-by-side inputs)
export const FormRow = styled.div`
  display: grid;
  grid-template-columns: ${({ columns }) => columns || "1fr 1fr"};
  gap: var(--Space-4);
`;

// Form Field (wrapper for Label + input)
export const FormField = styled.div``;

// Checkbox Field (wrapper for checkbox + label text)
export const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Default);
  cursor: pointer;
  margin-top: var(--Space-2);
`;

// Textarea
export const Textarea = styled.textarea`
  width: 100%;
  min-height: ${({ minHeight }) => minHeight || "80px"};
  padding: var(--Space-3);
  font-size: var(--Font-Size-Base);
  font-family: var(--Font-Family-Primary);
  color: var(--Color-Text-Default);
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-MD);
  resize: vertical;
  transition: border-color 0.2s, box-shadow 0.2s;

  &:focus {
    outline: none;
    border-color: var(--Color-Action-Primary);
    box-shadow: 0 0 0 3px var(--Color-Action-Primary-Light);
  }

  &::placeholder {
    color: var(--Color-Text-Muted);
  }

  &:disabled {
    ${disabledStyles}
    background: var(--Color-Background-Subtle);
  }
`;

// ========== TOGGLE SWITCH ==========

export const ToggleWrapper = styled.label`
  display: inline-flex;
  align-items: center;
  cursor: pointer;
`;

export const ToggleInput = styled.input`
  display: none;

  &:checked + div {
    background: var(--Color-Action-Primary);
  }

  &:checked + div::after {
    transform: translateX(20px);
  }
`;

export const ToggleSlider = styled.div`
  position: relative;
  width: 44px;
  height: 24px;
  background: var(--Color-Border-Bold);
  border-radius: var(--Radius-Full);
  transition: background 0.2s ease;

  &::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 20px;
    height: 20px;
    background: var(--Color-Background-Default);
    border-radius: var(--Radius-Full);
    transition: transform 0.2s ease;
    box-shadow: var(--Shadow-SM);
  }
`;

// ========== SETTINGS PAGE COMPONENTS ==========

export const SettingRow = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: var(--Space-4) 0;
  border-bottom: 1px solid var(--Color-Border-Default);

  &:last-child {
    border-bottom: none;
  }
`;

export const SettingInfo = styled.div`
  flex: 1;
  margin-right: var(--Space-6);
`;

export const SettingLabel = styled.div`
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
  margin-bottom: var(--Space-1);
`;

export const SettingDescription = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

export const SettingControl = styled.div`
  min-width: 200px;
`;

// ========== QUICK ACTION / LIST ITEM BUTTON ==========

export const QuickActionButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: var(--Space-3) var(--Space-4);
  background: var(--Color-Background-Root);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
  cursor: pointer;
  transition: all 0.15s ease;
  text-align: left;

  &:hover {
    background: var(--Color-Background-Default);
    border-color: var(--Color-Action-Primary);
  }
`;

export const QuickActionLabel = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

// ========== ALERT ==========

export const Alert = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-3) var(--Space-4);
  border-radius: var(--Radius-LG);
  font-size: var(--Font-Size-Base);
  background: ${({ variant }) => getVariantBgColor(variant || "error")};
  border: 1px solid ${({ variant }) => {
    switch (variant) {
      case "success": return "var(--Color-Status-Success-Border)";
      case "warning": return "var(--Color-Status-Warning-Border)";
      case "info": return "var(--Color-Status-Info-Border)";
      default: return "var(--Color-Action-Danger-Border)";
    }
  }};
  color: ${({ variant }) => getVariantColor(variant || "error")};
`;

// ========== TABS ==========

export const TabButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-3) var(--Space-4);
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  color: ${({ active }) => (active ? "var(--Color-Action-Primary)" : "var(--Color-Text-Subtle)")};
  background: transparent;
  border: none;
  border-bottom: 2px solid ${({ active }) => (active ? "var(--Color-Action-Primary)" : "transparent")};
  cursor: ${({ disabled }) => (disabled ? "not-allowed" : "pointer")};
  transition: all 0.15s ease;
  margin-bottom: -1px;
  opacity: ${({ disabled }) => (disabled ? 0.5 : 1)};

  &:hover:not(:disabled) {
    color: ${({ active }) => (active ? "var(--Color-Action-Primary)" : "var(--Color-Text-Bold)")};
  }

  svg {
    color: ${({ active }) => (active ? "var(--Color-Action-Primary)" : "var(--Color-Text-Muted)")};
  }
`;

// ========== PAGINATION ==========

export const PaginationButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: var(--Button-Height-SM);
  height: var(--Button-Height-SM);
  padding: 0 var(--Space-2);
  border: 1px solid ${({ active }) => (active ? "var(--Color-Action-Primary)" : "var(--Color-Border-Default)")};
  border-radius: var(--Radius-MD);
  background: ${({ active }) => (active ? "var(--Color-Action-Primary)" : "var(--Color-Background-Default)")};
  color: ${({ active }) => (active ? "var(--Color-Text-Inverse)" : "var(--Color-Text-Default)")};
  font-size: var(--Font-Size-Base);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover:not(:disabled) {
    background: ${({ active }) => (active ? "var(--Color-Action-Primary-Hover)" : "var(--Color-Background-Subtle)")};
  }

  &:disabled {
    ${disabledStyles}
  }
`;

// ========== TOOLBAR & ACTIONS ==========

export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  margin-bottom: var(--Space-6);
  flex-wrap: wrap;
`;

export const SearchInputWrapper = styled.div`
  width: ${({ width }) => width || "280px"};
`;

export const FilterWrapper = styled.div`
  width: ${({ width }) => width || "150px"};
`;

export const ActionsCell = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

// ========== TABLE CONTAINER ==========

export const TableContainer = styled.div`
  margin-bottom: var(--Space-4);
`;

// ========== ERROR PAGES ==========

export const ErrorCode = styled.h1`
  font-size: 120px;
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Border-Default);
  margin: 0;
  line-height: 1;
`;

export const ErrorTitle = styled(H2)`
  margin: var(--Space-6) 0 var(--Space-2) 0;
`;

export const ErrorDescription = styled(Body1)`
  color: var(--Color-Text-Subtle);
  max-width: 400px;
  margin-bottom: var(--Space-8);
`;

export const ErrorActions = styled.div`
  display: flex;
  gap: var(--Space-3);
`;

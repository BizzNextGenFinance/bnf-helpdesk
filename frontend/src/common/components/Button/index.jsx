import styled, { css } from "styled-components";
import { Loader2 } from "lucide-react";
import { buttonModeStyles, buttonSizeStyles } from "../global-styled-components";

const StyledButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--Space-2);
  border-radius: var(--Radius-MD);
  font-family: var(--Font-Family-Primary);
  font-weight: var(--Font-Weight-Medium);
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;

  ${({ mode }) => buttonModeStyles[mode] || buttonModeStyles.primary}
  ${({ size }) => buttonSizeStyles[size] || buttonSizeStyles.md}
  ${({ block }) => block && css`width: 100%;`}

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SpinnerIcon = styled(Loader2)`
  animation: spin 1s linear infinite;
`;

export const Button = ({
  children,
  variant = "primary",
  mode,
  size = "md",
  block = false,
  fullWidth = false,
  isLoading = false,
  loader = false,
  disabled = false,
  leftIcon,
  rightIcon,
  ...props
}) => {
  const buttonMode = mode || variant;
  const isFullWidth = block || fullWidth;
  const showLoader = isLoading || loader;

  return (
    <StyledButton
      mode={buttonMode}
      size={size}
      block={isFullWidth}
      disabled={disabled || showLoader}
      {...props}
    >
      {showLoader ? <SpinnerIcon size={16} /> : leftIcon}
      {children}
      {!showLoader && rightIcon}
    </StyledButton>
  );
};

export default Button;

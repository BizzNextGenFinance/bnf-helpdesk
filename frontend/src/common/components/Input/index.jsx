import styled, { css } from "styled-components";
import { Label, HelperText, disabledStyles } from "../global-styled-components";

const InputWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-1);
  ${({ fullWidth }) => fullWidth && css`width: 100%;`}
`;

const InputContainer = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  border: 1px solid ${({ hasError }) => (hasError ? "var(--Color-Action-Danger)" : "var(--Color-Border-Default)")};
  border-radius: var(--Radius-MD);
  background: ${({ disabled }) => (disabled ? "var(--Color-Background-Subtle)" : "var(--Color-Background-Default)")};
  transition: border-color var(--Transition-Fast), box-shadow var(--Transition-Fast);

  &:hover:not(:focus-within) {
    border-color: ${({ hasError, disabled }) => !disabled && (hasError ? "var(--Color-Action-Danger)" : "var(--Color-Border-Bold)")};
  }

  &:focus-within {
    border-color: ${({ hasError }) => (hasError ? "var(--Color-Action-Danger)" : "var(--Color-Action-Primary)")};
    box-shadow: ${({ hasError }) => hasError ? "var(--Focus-Ring-Danger)" : "var(--Focus-Ring)"};
  }

  ${({ disabled }) => disabled && disabledStyles}
`;

const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--Color-Text-Muted);
  ${({ position }) =>
    position === "left"
      ? css`padding-left: var(--Input-Padding);`
      : css`padding-right: var(--Input-Padding);`}
`;

const StyledInput = styled.input`
  flex: 1;
  border: none;
  outline: none;
  height: var(--Input-Height);
  padding: 0 var(--Input-Padding);
  font-size: var(--Font-Size-Base);
  font-family: var(--Font-Family-Primary);
  color: var(--Color-Text-Default);
  background: transparent;
  width: 100%;

  ${({ hasLeftIcon }) => hasLeftIcon && css`padding-left: var(--Input-Icon-Gap);`}
  ${({ hasRightIcon }) => hasRightIcon && css`padding-right: var(--Input-Icon-Gap);`}

  &::placeholder {
    color: var(--Color-Text-Muted);
  }

  &:disabled {
    cursor: not-allowed;
  }
`;

export const Input = ({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  fullWidth = true,
  disabled,
  ...props
}) => {
  return (
    <InputWrapper fullWidth={fullWidth}>
      {label && <Label>{label}</Label>}
      <InputContainer hasError={!!error} disabled={disabled}>
        {leftIcon && <IconWrapper position="left">{leftIcon}</IconWrapper>}
        <StyledInput
          hasLeftIcon={!!leftIcon}
          hasRightIcon={!!rightIcon}
          disabled={disabled}
          {...props}
        />
        {rightIcon && <IconWrapper position="right">{rightIcon}</IconWrapper>}
      </InputContainer>
      {(error || helperText) && (
        <HelperText isError={!!error}>{error || helperText}</HelperText>
      )}
    </InputWrapper>
  );
};

export default Input;

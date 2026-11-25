import styled, { css } from "styled-components";
import { ChevronDown } from "lucide-react";
import { Label, HelperText, disabledStyles } from "../global-styled-components";

const SelectWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-1);
  ${({ fullWidth }) => fullWidth && css`width: 100%;`}
`;

const SelectContainer = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`;

const StyledSelect = styled.select`
  appearance: none;
  width: 100%;
  height: var(--Input-Height);
  padding: 0 var(--Space-10) 0 var(--Input-Padding);
  font-size: var(--Font-Size-Base);
  font-family: var(--Font-Family-Primary);
  color: var(--Color-Text-Default);
  background: ${({ disabled }) => (disabled ? "var(--Color-Background-Subtle)" : "var(--Color-Background-Default)")};
  border: 1px solid ${({ hasError }) => (hasError ? "var(--Color-Action-Danger)" : "var(--Color-Border-Default)")};
  border-radius: var(--Radius-MD);
  cursor: ${({ disabled }) => (disabled ? "not-allowed" : "pointer")};
  transition: border-color 0.2s, box-shadow 0.2s;

  &:focus {
    outline: none;
    border-color: ${({ hasError }) => (hasError ? "var(--Color-Action-Danger)" : "var(--Color-Action-Primary)")};
    box-shadow: 0 0 0 3px ${({ hasError }) => (hasError ? "var(--Color-Action-Danger-Light)" : "var(--Color-Action-Primary-Light)")};
  }

  &:disabled {
    ${disabledStyles}
  }
`;

const ChevronIcon = styled(ChevronDown)`
  position: absolute;
  right: var(--Input-Padding);
  pointer-events: none;
  color: var(--Color-Text-Subtle);
`;

export const Select = ({
  label,
  error,
  helperText,
  options = [],
  placeholder,
  fullWidth = true,
  disabled,
  ...props
}) => {
  return (
    <SelectWrapper fullWidth={fullWidth}>
      {label && <Label>{label}</Label>}
      <SelectContainer>
        <StyledSelect hasError={!!error} disabled={disabled} {...props}>
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </StyledSelect>
        <ChevronIcon size={16} />
      </SelectContainer>
      {(error || helperText) && (
        <HelperText isError={!!error}>{error || helperText}</HelperText>
      )}
    </SelectWrapper>
  );
};

export default Select;

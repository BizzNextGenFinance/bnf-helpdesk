import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import styled, { css, keyframes } from "styled-components";
import { ChevronDown, Check } from "lucide-react";
import { Label, HelperText, disabledStyles } from "../global-styled-components";

const slideDownIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-8px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const slideDownOut = keyframes`
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(-8px) scale(0.96);
  }
`;

const slideUpIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const slideUpOut = keyframes`
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
  }
`;

const SelectWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-1);
  ${({ $fullWidth }) => $fullWidth && css`width: 100%;`}
`;

const SelectTrigger = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: var(--Input-Height);
  padding: 0 var(--Space-3);
  font-size: var(--Font-Size-Base);
  font-family: var(--Font-Family-Primary);
  color: ${({ $hasValue }) => ($hasValue ? "var(--Color-Text-Default)" : "var(--Color-Text-Muted)")};
  background: ${({ disabled }) => (disabled ? "var(--Color-Background-Subtle)" : "var(--Color-Background-Default)")};
  border: 1px solid ${({ $hasError, $isOpen }) =>
    $hasError ? "var(--Color-Action-Danger)" :
    $isOpen ? "var(--Color-Action-Primary)" : "var(--Color-Border-Default)"};
  border-radius: var(--Radius-MD);
  cursor: ${({ disabled }) => (disabled ? "not-allowed" : "pointer")};
  transition: border-color 0.2s, box-shadow 0.2s;
  text-align: left;

  &:focus {
    outline: none;
    border-color: ${({ $hasError }) => ($hasError ? "var(--Color-Action-Danger)" : "var(--Color-Action-Primary)")};
    box-shadow: 0 0 0 3px ${({ $hasError }) => ($hasError ? "var(--Color-Action-Danger-Light)" : "var(--Color-Action-Primary-Light)")};
  }

  &:disabled {
    ${disabledStyles}
  }
`;

const TriggerText = styled.span`
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ChevronIcon = styled(ChevronDown)`
  flex-shrink: 0;
  margin-left: var(--Space-2);
  color: var(--Color-Text-Subtle);
  transition: transform 0.2s ease;
  transform: ${({ $isOpen }) => ($isOpen ? "rotate(180deg)" : "rotate(0)")};
`;

const DropdownMenu = styled.div`
  position: fixed;
  min-width: ${({ $width }) => $width}px;
  max-height: 280px;
  overflow-y: auto;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-MD);
  box-shadow: var(--Shadow-LG);
  z-index: 9999;
  padding: var(--Space-1) 0;
  transform-origin: ${({ $openAbove }) => ($openAbove ? "bottom center" : "top center")};

  animation: ${({ $isClosing, $openAbove }) => {
    if ($isClosing) {
      return $openAbove ? slideUpOut : slideDownOut;
    }
    return $openAbove ? slideUpIn : slideDownIn;
  }} 0.15s ease-out forwards;

  /* Custom scrollbar */
  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: var(--Color-Border-Default);
    border-radius: 3px;
  }
  &::-webkit-scrollbar-thumb:hover {
    background: var(--Color-Text-Muted);
  }
`;

const OptionItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-2) var(--Space-3);
  font-size: var(--Font-Size-Base);
  color: ${({ $isDisabled }) => ($isDisabled ? "var(--Color-Text-Muted)" : "var(--Color-Text-Default)")};
  background: ${({ $isSelected, $isHighlighted }) =>
    $isSelected ? "var(--Color-Action-Primary-Light)" :
    $isHighlighted ? "var(--Color-Background-Hover)" : "transparent"};
  cursor: ${({ $isDisabled }) => ($isDisabled ? "not-allowed" : "pointer")};
  transition: background 0.1s ease;

  &:hover {
    background: ${({ $isDisabled, $isSelected }) =>
      $isDisabled ? "transparent" :
      $isSelected ? "var(--Color-Action-Primary-Light)" : "var(--Color-Background-Hover)"};
  }
`;

const CheckIcon = styled(Check)`
  flex-shrink: 0;
  color: var(--Color-Action-Primary);
`;

const EmptyMessage = styled.div`
  padding: var(--Space-3);
  text-align: center;
  color: var(--Color-Text-Muted);
  font-size: var(--Font-Size-SM);
`;

const ANIMATION_DURATION = 150;

export const Select = ({
  label,
  error,
  helperText,
  options = [],
  placeholder = "Select an option",
  fullWidth = true,
  disabled,
  value,
  onChange,
  name,
  id,
  ...props
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, openAbove: false });

  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);
  const optionsRef = useRef([]);
  const closeTimeoutRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value);
  const displayText = selectedOption?.label || placeholder;

  const updateDropdownPosition = useCallback(() => {
    if (!triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const dropdownHeight = Math.min(280, options.length * 40 + 8);

    const openAbove = spaceBelow < dropdownHeight && spaceAbove > spaceBelow;

    setDropdownPosition({
      top: openAbove ? rect.top - dropdownHeight - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      openAbove,
    });
  }, [options.length]);

  const openDropdown = useCallback(() => {
    if (disabled) return;
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    updateDropdownPosition();
    setIsClosing(false);
    setIsOpen(true);
    setIsVisible(true);
    const selectedIndex = options.findIndex((opt) => opt.value === value);
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [disabled, updateDropdownPosition, options, value]);

  const closeDropdown = useCallback(() => {
    setIsClosing(true);
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
      setIsVisible(false);
      setIsClosing(false);
      setHighlightedIndex(-1);
    }, ANIMATION_DURATION);
  }, []);

  const selectOption = useCallback((option) => {
    if (option.disabled) return;

    if (onChange) {
      const syntheticEvent = {
        target: { value: option.value, name },
        currentTarget: { value: option.value, name },
      };
      onChange(syntheticEvent);
    }
    closeDropdown();
    triggerRef.current?.focus();
  }, [onChange, name, closeDropdown]);

  const handleTriggerClick = () => {
    if (isOpen && !isClosing) {
      closeDropdown();
    } else {
      openDropdown();
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;

    switch (e.key) {
      case "Enter":
      case " ":
        e.preventDefault();
        if (isOpen && !isClosing && highlightedIndex >= 0) {
          selectOption(options[highlightedIndex]);
        } else {
          openDropdown();
        }
        break;
      case "Escape":
        e.preventDefault();
        closeDropdown();
        break;
      case "ArrowDown":
        e.preventDefault();
        if (!isOpen) {
          openDropdown();
        } else {
          setHighlightedIndex((prev) => {
            let next = prev + 1;
            while (next < options.length && options[next]?.disabled) {
              next++;
            }
            return next < options.length ? next : prev;
          });
        }
        break;
      case "ArrowUp":
        e.preventDefault();
        if (isOpen) {
          setHighlightedIndex((prev) => {
            let next = prev - 1;
            while (next >= 0 && options[next]?.disabled) {
              next--;
            }
            return next >= 0 ? next : prev;
          });
        }
        break;
      case "Tab":
        if (isOpen) {
          closeDropdown();
        }
        break;
      default:
        break;
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!isVisible) return;

    const handleClickOutside = (e) => {
      if (
        triggerRef.current && !triggerRef.current.contains(e.target) &&
        dropdownRef.current && !dropdownRef.current.contains(e.target)
      ) {
        closeDropdown();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isVisible, closeDropdown]);

  // Update position on scroll/resize
  useEffect(() => {
    if (!isVisible) return;

    const handlePositionUpdate = () => updateDropdownPosition();

    window.addEventListener("scroll", handlePositionUpdate, true);
    window.addEventListener("resize", handlePositionUpdate);

    return () => {
      window.removeEventListener("scroll", handlePositionUpdate, true);
      window.removeEventListener("resize", handlePositionUpdate);
    };
  }, [isVisible, updateDropdownPosition]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && optionsRef.current[highlightedIndex]) {
      optionsRef.current[highlightedIndex].scrollIntoView({
        block: "nearest",
      });
    }
  }, [isOpen, highlightedIndex]);

  return (
    <SelectWrapper $fullWidth={fullWidth}>
      {label && <Label>{label}</Label>}

      <SelectTrigger
        ref={triggerRef}
        type="button"
        onClick={handleTriggerClick}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        $hasError={!!error}
        $hasValue={!!selectedOption}
        $isOpen={isOpen}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={label ? undefined : id}
        id={id}
        {...props}
      >
        <TriggerText>{displayText}</TriggerText>
        <ChevronIcon size={16} $isOpen={isOpen} />
      </SelectTrigger>

      {isVisible && createPortal(
        <DropdownMenu
          ref={dropdownRef}
          role="listbox"
          style={{
            top: dropdownPosition.top,
            left: dropdownPosition.left,
          }}
          $width={dropdownPosition.width}
          $isClosing={isClosing}
          $openAbove={dropdownPosition.openAbove}
        >
          {options.length === 0 ? (
            <EmptyMessage>No options available</EmptyMessage>
          ) : (
            options.map((option, index) => (
              <OptionItem
                key={option.value}
                ref={(el) => (optionsRef.current[index] = el)}
                role="option"
                aria-selected={option.value === value}
                $isSelected={option.value === value}
                $isHighlighted={index === highlightedIndex}
                $isDisabled={option.disabled}
                onClick={() => selectOption(option)}
                onMouseEnter={() => !option.disabled && setHighlightedIndex(index)}
              >
                {option.label}
                {option.value === value && <CheckIcon size={16} />}
              </OptionItem>
            ))
          )}
        </DropdownMenu>,
        document.body
      )}

      {(error || helperText) && (
        <HelperText isError={!!error}>{error || helperText}</HelperText>
      )}
    </SelectWrapper>
  );
};

export default Select;

import { useState } from "react";
import styled from "styled-components";
import { Eye, EyeOff } from "lucide-react";
import Input from "./index";

const ToggleButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  color: var(--Color-Text-Muted);
  transition: color 0.2s;

  &:hover {
    color: var(--Color-Text-Default);
  }

  &:focus {
    outline: none;
  }
`;

export const PasswordInput = ({ ...props }) => {
  const [showPassword, setShowPassword] = useState(false);

  const toggleVisibility = (e) => {
    e.preventDefault();
    setShowPassword((prev) => !prev);
  };

  return (
    <Input
      {...props}
      type={showPassword ? "text" : "password"}
      rightIcon={
        <ToggleButton
          type="button"
          onClick={toggleVisibility}
          tabIndex={-1}
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </ToggleButton>
      }
    />
  );
};

export default PasswordInput;

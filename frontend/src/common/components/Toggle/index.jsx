import { ToggleWrapper, ToggleInput, ToggleSlider } from "../global-styled-components";

const Toggle = ({ checked, onChange, disabled }) => {
  return (
    <ToggleWrapper>
      <ToggleInput
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <ToggleSlider />
    </ToggleWrapper>
  );
};

export default Toggle;

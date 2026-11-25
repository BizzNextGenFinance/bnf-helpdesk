import {
  SettingRow,
  SettingInfo,
  SettingLabel,
  SettingDescription,
  SettingControl,
} from "../global-styled-components";

const SettingItem = ({ label, description, children }) => {
  return (
    <SettingRow>
      <SettingInfo>
        <SettingLabel>{label}</SettingLabel>
        <SettingDescription>{description}</SettingDescription>
      </SettingInfo>
      <SettingControl>{children}</SettingControl>
    </SettingRow>
  );
};

export default SettingItem;

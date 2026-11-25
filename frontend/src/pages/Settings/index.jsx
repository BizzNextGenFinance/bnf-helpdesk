import { useState } from "react";
import styled from "styled-components";
import { Save, Bell, Shield, Palette, Globe, Mail } from "lucide-react";
import Button from "../../common/components/Button";
import Input from "../../common/components/Input";
import Select from "../../common/components/Select";
import Toggle from "../../common/components/Toggle";
import SettingItem from "../../common/components/SettingItem";
import { Card, CardHeader, CardBody } from "../../common/components/Card";
import { Tabs, TabPanel } from "../../common/components/Tabs";
import {
  PageHeader,
  PageHeaderContent,
  PageTitle,
  PageSubtitle,
} from "../../common/components/global-styled-components";

const SettingsGrid = styled.div`
  display: grid;
  gap: var(--Space-6);
`;

const SaveButton = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-top: var(--Space-6);
  padding-top: var(--Space-6);
  border-top: 1px solid var(--Color-Border-Default);
`;

const Settings = () => {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState({
    companyName: "Business NextGen Finance",
    timezone: "Asia/Kolkata",
    language: "en",
    emailNotifications: true,
    smsNotifications: true,
    escalationAlerts: true,
    slaBreachAlerts: true,
    twoFactorAuth: false,
    sessionTimeout: "30",
    passwordExpiry: "90",
    theme: "light",
    dateFormat: "DD/MM/YYYY",
    smtpHost: "",
    smtpPort: "587",
    smtpUser: "",
    smsProvider: "twilio",
  });

  const handleToggle = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleChange = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const tabs = [
    { id: "general", label: "General", icon: <Globe size={16} /> },
    { id: "notifications", label: "Notifications", icon: <Bell size={16} /> },
    { id: "security", label: "Security", icon: <Shield size={16} /> },
    { id: "appearance", label: "Appearance", icon: <Palette size={16} /> },
    { id: "integrations", label: "Integrations", icon: <Mail size={16} /> },
  ];

  return (
    <>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>Settings</PageTitle>
          <PageSubtitle>Configure system preferences</PageSubtitle>
        </PageHeaderContent>
      </PageHeader>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab}>
        <TabPanel id="general" activeTab={activeTab}>
          <SettingsGrid>
            <Card>
              <CardHeader>Organization Settings</CardHeader>
              <CardBody>
                <SettingItem
                  label="Company Name"
                  description="Your organization name displayed in communications"
                >
                  <Input
                    value={settings.companyName}
                    onChange={(e) => handleChange("companyName", e.target.value)}
                  />
                </SettingItem>
                <SettingItem
                  label="Timezone"
                  description="Default timezone for SLA calculations"
                >
                  <Select
                    value={settings.timezone}
                    onChange={(e) => handleChange("timezone", e.target.value)}
                    options={[
                      { value: "Asia/Kolkata", label: "Asia/Kolkata (IST)" },
                      { value: "UTC", label: "UTC" },
                      { value: "America/New_York", label: "America/New_York (EST)" },
                    ]}
                  />
                </SettingItem>
                <SettingItem
                  label="Default Language"
                  description="System language for communications"
                >
                  <Select
                    value={settings.language}
                    onChange={(e) => handleChange("language", e.target.value)}
                    options={[
                      { value: "en", label: "English" },
                      { value: "hi", label: "Hindi" },
                    ]}
                  />
                </SettingItem>
              </CardBody>
            </Card>
          </SettingsGrid>
        </TabPanel>

        <TabPanel id="notifications" activeTab={activeTab}>
          <SettingsGrid>
            <Card>
              <CardHeader>Notification Preferences</CardHeader>
              <CardBody>
                <SettingItem
                  label="Email Notifications"
                  description="Send email notifications for case updates"
                >
                  <Toggle
                    checked={settings.emailNotifications}
                    onChange={() => handleToggle("emailNotifications")}
                  />
                </SettingItem>
                <SettingItem
                  label="SMS Notifications"
                  description="Send SMS for urgent case updates"
                >
                  <Toggle
                    checked={settings.smsNotifications}
                    onChange={() => handleToggle("smsNotifications")}
                  />
                </SettingItem>
                <SettingItem
                  label="Escalation Alerts"
                  description="Notify supervisors when cases escalate"
                >
                  <Toggle
                    checked={settings.escalationAlerts}
                    onChange={() => handleToggle("escalationAlerts")}
                  />
                </SettingItem>
                <SettingItem
                  label="SLA Breach Alerts"
                  description="Alert when SLA targets are at risk"
                >
                  <Toggle
                    checked={settings.slaBreachAlerts}
                    onChange={() => handleToggle("slaBreachAlerts")}
                  />
                </SettingItem>
              </CardBody>
            </Card>
          </SettingsGrid>
        </TabPanel>

        <TabPanel id="security" activeTab={activeTab}>
          <SettingsGrid>
            <Card>
              <CardHeader>Security Settings</CardHeader>
              <CardBody>
                <SettingItem
                  label="Two-Factor Authentication"
                  description="Require 2FA for all users"
                >
                  <Toggle
                    checked={settings.twoFactorAuth}
                    onChange={() => handleToggle("twoFactorAuth")}
                  />
                </SettingItem>
                <SettingItem
                  label="Session Timeout"
                  description="Auto logout after inactivity (minutes)"
                >
                  <Select
                    value={settings.sessionTimeout}
                    onChange={(e) => handleChange("sessionTimeout", e.target.value)}
                    options={[
                      { value: "15", label: "15 minutes" },
                      { value: "30", label: "30 minutes" },
                      { value: "60", label: "1 hour" },
                      { value: "120", label: "2 hours" },
                    ]}
                  />
                </SettingItem>
                <SettingItem
                  label="Password Expiry"
                  description="Force password reset after (days)"
                >
                  <Select
                    value={settings.passwordExpiry}
                    onChange={(e) => handleChange("passwordExpiry", e.target.value)}
                    options={[
                      { value: "30", label: "30 days" },
                      { value: "60", label: "60 days" },
                      { value: "90", label: "90 days" },
                      { value: "never", label: "Never" },
                    ]}
                  />
                </SettingItem>
              </CardBody>
            </Card>
          </SettingsGrid>
        </TabPanel>

        <TabPanel id="appearance" activeTab={activeTab}>
          <SettingsGrid>
            <Card>
              <CardHeader>Display Settings</CardHeader>
              <CardBody>
                <SettingItem
                  label="Theme"
                  description="Choose light or dark mode"
                >
                  <Select
                    value={settings.theme}
                    onChange={(e) => handleChange("theme", e.target.value)}
                    options={[
                      { value: "light", label: "Light" },
                      { value: "dark", label: "Dark" },
                      { value: "system", label: "System" },
                    ]}
                  />
                </SettingItem>
                <SettingItem
                  label="Date Format"
                  description="How dates are displayed"
                >
                  <Select
                    value={settings.dateFormat}
                    onChange={(e) => handleChange("dateFormat", e.target.value)}
                    options={[
                      { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
                      { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
                      { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
                    ]}
                  />
                </SettingItem>
              </CardBody>
            </Card>
          </SettingsGrid>
        </TabPanel>

        <TabPanel id="integrations" activeTab={activeTab}>
          <SettingsGrid>
            <Card>
              <CardHeader>Email (SMTP)</CardHeader>
              <CardBody>
                <SettingItem
                  label="SMTP Host"
                  description="Email server hostname"
                >
                  <Input
                    placeholder="smtp.example.com"
                    value={settings.smtpHost}
                    onChange={(e) => handleChange("smtpHost", e.target.value)}
                  />
                </SettingItem>
                <SettingItem
                  label="SMTP Port"
                  description="Email server port"
                >
                  <Input
                    value={settings.smtpPort}
                    onChange={(e) => handleChange("smtpPort", e.target.value)}
                  />
                </SettingItem>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>SMS Provider</CardHeader>
              <CardBody>
                <SettingItem
                  label="Provider"
                  description="SMS gateway service"
                >
                  <Select
                    value={settings.smsProvider}
                    onChange={(e) => handleChange("smsProvider", e.target.value)}
                    options={[
                      { value: "twilio", label: "Twilio" },
                      { value: "sns", label: "AWS SNS" },
                      { value: "msg91", label: "MSG91" },
                    ]}
                  />
                </SettingItem>
              </CardBody>
            </Card>
          </SettingsGrid>
        </TabPanel>
      </Tabs>

      <SaveButton>
        <Button leftIcon={<Save size={18} />}>Save Settings</Button>
      </SaveButton>
    </>
  );
};

export default Settings;

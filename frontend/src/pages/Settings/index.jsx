import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import styled from "styled-components";
import { Save, Bell, Shield, Palette, Globe, Mail, Bot, AlertTriangle } from "lucide-react";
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
import AdminService from "../../services/admin.service";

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

const WarningBanner = styled.div`
  display: flex;
  align-items: flex-start;
  gap: var(--Space-3);
  padding: var(--Space-4);
  background: var(--Color-Warning-Subtle, #fef3c7);
  border: 1px solid var(--Color-Warning-Default, #f59e0b);
  border-radius: var(--Radius-MD);
  margin-bottom: var(--Space-4);
  color: var(--Color-Warning-Bold, #92400e);
  font-size: var(--Font-Size-SM);
`;

const AIStatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-1) var(--Space-3);
  border-radius: var(--Radius-Full);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  background: ${({ $enabled }) =>
    $enabled ? "var(--Color-Success-Subtle, #dcfce7)" : "var(--Color-Error-Subtle, #fee2e2)"};
  color: ${({ $enabled }) =>
    $enabled ? "var(--Color-Success-Bold, #166534)" : "var(--Color-Error-Bold, #991b1b)"};
`;

const LoadingText = styled.span`
  color: var(--Color-Text-Subtle);
  font-size: var(--Font-Size-SM);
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

  // AI Settings state
  const [aiSettings, setAISettings] = useState({
    aiEnabled: true,
    aiHandoverThreshold: 0.6,
    aiMaxConversationTurns: 10,
  });
  const [aiLoading, setAILoading] = useState(false);
  const [aiToggling, setAIToggling] = useState(false);

  // Get user role from Redux store
  const user = useSelector((state) => state.auth?.user);
  const isAdmin = user?.role === "ADMIN";

  // Load AI settings on mount (admin only)
  useEffect(() => {
    if (isAdmin) {
      loadAISettings();
    }
  }, [isAdmin]);

  const loadAISettings = async () => {
    setAILoading(true);
    try {
      const response = await AdminService.getAISettings();
      if (response.data?.success) {
        setAISettings(response.data.data);
      }
    } catch (error) {
      console.error("Failed to load AI settings:", error);
    } finally {
      setAILoading(false);
    }
  };

  const handleAIToggle = async () => {
    setAIToggling(true);
    try {
      const newState = !aiSettings.aiEnabled;
      const response = await AdminService.toggleAI(newState);
      if (response.data?.success) {
        setAISettings((prev) => ({ ...prev, aiEnabled: newState }));
      }
    } catch (error) {
      console.error("Failed to toggle AI:", error);
    } finally {
      setAIToggling(false);
    }
  };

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
    ...(isAdmin ? [{ id: "ai", label: "AI Configuration", icon: <Bot size={16} /> }] : []),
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
                  description="Notify GRO when cases escalate"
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

        {isAdmin && (
          <TabPanel id="ai" activeTab={activeTab}>
            <SettingsGrid>
              <Card>
                <CardHeader>AI Kill Switch</CardHeader>
                <CardBody>
                  {!aiSettings.aiEnabled && (
                    <WarningBanner>
                      <AlertTriangle size={20} />
                      <div>
                        <strong>AI Assistant is currently disabled.</strong>
                        <br />
                        All customer chats are being routed directly to human agents.
                        Enable AI to resume automated responses.
                      </div>
                    </WarningBanner>
                  )}
                  <SettingItem
                    label="AI Assistant"
                    description="Enable or disable AI-powered customer support. When disabled, all chats go directly to human agents."
                  >
                    {aiLoading ? (
                      <LoadingText>Loading...</LoadingText>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <Toggle
                          checked={aiSettings.aiEnabled}
                          onChange={handleAIToggle}
                          disabled={aiToggling}
                        />
                        <AIStatusBadge $enabled={aiSettings.aiEnabled}>
                          {aiSettings.aiEnabled ? "Enabled" : "Disabled"}
                        </AIStatusBadge>
                      </div>
                    )}
                  </SettingItem>
                </CardBody>
              </Card>

              <Card>
                <CardHeader>AI Behavior</CardHeader>
                <CardBody>
                  <SettingItem
                    label="Handover Threshold"
                    description="Confidence level below which AI hands over to human agent (0.0 - 1.0)"
                  >
                    <Input
                      type="number"
                      min="0"
                      max="1"
                      step="0.1"
                      value={aiSettings.aiHandoverThreshold}
                      disabled
                      style={{ width: "100px" }}
                    />
                  </SettingItem>
                  <SettingItem
                    label="Max Conversation Turns"
                    description="Maximum AI conversation turns before auto-handover to agent"
                  >
                    <Input
                      type="number"
                      min="1"
                      max="50"
                      value={aiSettings.aiMaxConversationTurns}
                      disabled
                      style={{ width: "100px" }}
                    />
                  </SettingItem>
                </CardBody>
              </Card>
            </SettingsGrid>
          </TabPanel>
        )}
      </Tabs>

      <SaveButton>
        <Button leftIcon={<Save size={18} />}>Save Settings</Button>
      </SaveButton>
    </>
  );
};

export default Settings;

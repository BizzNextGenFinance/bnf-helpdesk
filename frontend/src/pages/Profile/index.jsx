import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useSearchParams } from "react-router-dom";
import styled from "styled-components";
import {
  User,
  Mail,
  Badge,
  Shield,
  Clock,
  Key,
  Monitor,
  Smartphone,
  LogOut,
  AlertCircle,
  CheckCircle,
  Loader2,
  Trash2,
} from "lucide-react";
import { Card, CardHeader, CardBody } from "../../common/components/Card";
import Button from "../../common/components/Button";
import Input from "../../common/components/Input";
import PasswordInput from "../../common/components/Input/PasswordInput";
import Avatar from "../../common/components/Avatar";
import { Tabs, TabPanel } from "../../common/components/Tabs";
import {
  PageHeader,
  PageHeaderContent,
  PageTitle,
  PageSubtitle,
  Alert,
} from "../../common/components/global-styled-components";
import AuthService from "../../services/auth.service";
import { logout } from "../../common/redux/actions/authActions";
import LogoutConfirmationModal from "../../common/components/LogoutConfirmationModal";

const ProfileGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: var(--Space-6);

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const ProfileCard = styled(Card)`
  height: fit-content;
`;

const ProfileHeader = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--Space-6) var(--Space-4);
  text-align: center;
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const AvatarWrapper = styled.div`
  margin-bottom: var(--Space-4);
`;

const ProfileName = styled.h2`
  font-size: var(--Font-Size-XL);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0 0 var(--Space-1) 0;
`;

const ProfileEmail = styled.div`
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Subtle);
  margin-bottom: var(--Space-3);
`;

const RoleBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-2) var(--Space-3);
  background: var(--Color-Action-Primary-Light);
  color: var(--Color-Action-Primary);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-Full);
  text-transform: capitalize;
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-1);
  padding: var(--Space-1) var(--Space-2);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-Full);
  text-transform: capitalize;
  background: ${({ $status }) =>
    $status === "active"
      ? "var(--Color-Status-Success-Light)"
      : "var(--Color-Status-Warning-Light)"};
  color: ${({ $status }) =>
    $status === "active"
      ? "var(--Color-Status-Success)"
      : "var(--Color-Status-Warning)"};
  margin-left: var(--Space-2);
`;

const ProfileDetails = styled.div`
  padding: var(--Space-4);
`;

const DetailItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-3) 0;
  border-bottom: 1px solid var(--Color-Border-Default);

  &:last-child {
    border-bottom: none;
  }
`;

const DetailIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-MD);
  color: var(--Color-Text-Subtle);
`;

const DetailContent = styled.div`
  flex: 1;
`;

const DetailLabel = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--Space-1);
`;

const DetailValue = styled.div`
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Bold);
`;

const FormSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-4);
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
`;

const FormLabel = styled.label`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Default);
`;

const FormActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: var(--Space-3);
  margin-top: var(--Space-4);
  padding-top: var(--Space-4);
  border-top: 1px solid var(--Color-Border-Default);
`;

const SessionList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-3);
`;

const SessionItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-4);
  padding: var(--Space-4);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-LG);
  border: 1px solid var(--Color-Border-Default);
`;

const SessionIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  background: var(--Color-Background-Default);
  border-radius: var(--Radius-MD);
  color: var(--Color-Text-Subtle);
`;

const SessionInfo = styled.div`
  flex: 1;
`;

const SessionDevice = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
  margin-bottom: var(--Space-1);
`;

const SessionMeta = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const CurrentBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-1);
  padding: var(--Space-1) var(--Space-2);
  background: var(--Color-Status-Success-Light);
  color: var(--Color-Status-Success);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-Full);
  margin-left: var(--Space-2);
`;

const SessionActions = styled.div`
  display: flex;
  gap: var(--Space-2);
`;

const EmptyState = styled.div`
  text-align: center;
  padding: var(--Space-8);
  color: var(--Color-Text-Subtle);
`;

const LogoutAllSection = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-4);
  background: var(--Color-Action-Danger-Light);
  border: 1px solid var(--Color-Action-Danger-Border);
  border-radius: var(--Radius-LG);
  margin-top: var(--Space-4);
`;

const LogoutAllInfo = styled.div`
  flex: 1;
`;

const LogoutAllTitle = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Action-Danger);
  margin-bottom: var(--Space-1);
`;

const LogoutAllDescription = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const LoadingSpinner = styled(Loader2)`
  animation: spin 1s linear infinite;
  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
`;

const formatDate = (dateString) => {
  if (!dateString) return "Never";
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getDeviceIcon = (deviceInfo) => {
  if (!deviceInfo) return <Monitor size={20} />;
  const lower = deviceInfo.toLowerCase();
  if (lower.includes("mobile") || lower.includes("android") || lower.includes("iphone")) {
    return <Smartphone size={20} />;
  }
  return <Monitor size={20} />;
};

const getDeviceName = (userAgent, deviceInfo) => {
  if (deviceInfo) return deviceInfo;
  if (!userAgent) return "Unknown Device";

  if (userAgent.includes("Windows")) return "Windows PC";
  if (userAgent.includes("Mac")) return "Mac";
  if (userAgent.includes("Linux")) return "Linux";
  if (userAgent.includes("Android")) return "Android Device";
  if (userAgent.includes("iPhone")) return "iPhone";
  if (userAgent.includes("iPad")) return "iPad";

  return "Unknown Device";
};

const Profile = () => {
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const initialTab = searchParams.get("tab") || "profile";
  const [activeTab, setActiveTab] = useState(initialTab);

  // Password change state
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Sessions state
  const [sessions, setSessions] = useState([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [isRevokingSession, setIsRevokingSession] = useState(null);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  // Logout modal state
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const fullName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.name || "User";

  const tabs = [
    { id: "profile", label: "Profile", icon: <User size={16} /> },
    { id: "security", label: "Security", icon: <Key size={16} /> },
    { id: "sessions", label: "Sessions", icon: <Monitor size={16} /> },
  ];

  useEffect(() => {
    if (activeTab === "sessions") {
      loadSessions();
    }
  }, [activeTab]);

  const loadSessions = async () => {
    setIsLoadingSessions(true);
    try {
      const response = await AuthService.getSessions();
      setSessions(response.data?.data || []);
    } catch (error) {
      console.error("Failed to load sessions:", error);
    } finally {
      setIsLoadingSessions(false);
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
    setPasswordError("");
    setPasswordSuccess("");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }

    if (passwords.newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters");
      return;
    }

    setIsChangingPassword(true);
    try {
      await AuthService.changePassword(
        passwords.currentPassword,
        passwords.newPassword,
        passwords.confirmPassword
      );
      setPasswordSuccess("Password changed successfully");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      setPasswordError(
        error.response?.data?.error?.message || "Failed to change password"
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    setIsRevokingSession(sessionId);
    try {
      await AuthService.revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (error) {
      console.error("Failed to revoke session:", error);
    } finally {
      setIsRevokingSession(null);
    }
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    try {
      await AuthService.logoutAll();
      await loadSessions();
    } catch (error) {
      console.error("Failed to logout all sessions:", error);
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      dispatch(logout());
    } catch (error) {
      console.error("Logout failed:", error);
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>My Profile</PageTitle>
          <PageSubtitle>Manage your account settings and security</PageSubtitle>
        </PageHeaderContent>
      </PageHeader>

      <ProfileGrid>
        <ProfileCard>
          <ProfileHeader>
            <AvatarWrapper>
              <Avatar name={fullName} src={user?.avatarUrl} size="xl" />
            </AvatarWrapper>
            <ProfileName>{fullName}</ProfileName>
            <ProfileEmail>{user?.email}</ProfileEmail>
            <RoleBadge>
              <Shield size={14} />
              {user?.role || "User"}
            </RoleBadge>
          </ProfileHeader>
          <ProfileDetails>
            <DetailItem>
              <DetailIcon>
                <Badge size={18} />
              </DetailIcon>
              <DetailContent>
                <DetailLabel>Employee ID</DetailLabel>
                <DetailValue>{user?.employeeId || "—"}</DetailValue>
              </DetailContent>
            </DetailItem>
            <DetailItem>
              <DetailIcon>
                <Mail size={18} />
              </DetailIcon>
              <DetailContent>
                <DetailLabel>Email Address</DetailLabel>
                <DetailValue>{user?.email || "—"}</DetailValue>
              </DetailContent>
            </DetailItem>
            <DetailItem>
              <DetailIcon>
                <Shield size={18} />
              </DetailIcon>
              <DetailContent>
                <DetailLabel>Account Status</DetailLabel>
                <DetailValue>
                  {user?.status || "Active"}
                  <StatusBadge $status={user?.status?.toLowerCase() || "active"}>
                    {user?.status || "Active"}
                  </StatusBadge>
                </DetailValue>
              </DetailContent>
            </DetailItem>
            <DetailItem>
              <DetailIcon>
                <Clock size={18} />
              </DetailIcon>
              <DetailContent>
                <DetailLabel>Last Login</DetailLabel>
                <DetailValue>{formatDate(user?.lastLoginAt)}</DetailValue>
              </DetailContent>
            </DetailItem>
          </ProfileDetails>
        </ProfileCard>

        <div>
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab}>
            <TabPanel id="profile" activeTab={activeTab}>
              <Card>
                <CardHeader>Personal Information</CardHeader>
                <CardBody>
                  <FormSection>
                    <FormGroup>
                      <FormLabel>Full Name</FormLabel>
                      <Input value={fullName} disabled />
                    </FormGroup>
                    <FormGroup>
                      <FormLabel>Email Address</FormLabel>
                      <Input value={user?.email || ""} disabled />
                    </FormGroup>
                    <FormGroup>
                      <FormLabel>Role</FormLabel>
                      <Input
                        value={user?.role || ""}
                        disabled
                        style={{ textTransform: "capitalize" }}
                      />
                    </FormGroup>
                  </FormSection>
                  <Alert
                    variant="info"
                    style={{ marginTop: "var(--Space-4)" }}
                  >
                    <AlertCircle size={18} />
                    Contact your administrator to update your profile information.
                  </Alert>
                </CardBody>
              </Card>
            </TabPanel>

            <TabPanel id="security" activeTab={activeTab}>
              <Card>
                <CardHeader>Change Password</CardHeader>
                <CardBody>
                  <form onSubmit={handleChangePassword}>
                    <FormSection>
                      {passwordError && (
                        <Alert variant="error">
                          <AlertCircle size={18} />
                          {passwordError}
                        </Alert>
                      )}
                      {passwordSuccess && (
                        <Alert variant="success">
                          <CheckCircle size={18} />
                          {passwordSuccess}
                        </Alert>
                      )}
                      <FormGroup>
                        <FormLabel>Current Password</FormLabel>
                        <PasswordInput
                          name="currentPassword"
                          value={passwords.currentPassword}
                          onChange={handlePasswordChange}
                          placeholder="Enter your current password"
                          required
                        />
                      </FormGroup>
                      <FormGroup>
                        <FormLabel>New Password</FormLabel>
                        <PasswordInput
                          name="newPassword"
                          value={passwords.newPassword}
                          onChange={handlePasswordChange}
                          placeholder="Enter new password (min 8 characters)"
                          required
                        />
                      </FormGroup>
                      <FormGroup>
                        <FormLabel>Confirm New Password</FormLabel>
                        <PasswordInput
                          name="confirmPassword"
                          value={passwords.confirmPassword}
                          onChange={handlePasswordChange}
                          placeholder="Confirm new password"
                          required
                        />
                      </FormGroup>
                    </FormSection>
                    <FormActions>
                      <Button
                        type="submit"
                        isLoading={isChangingPassword}
                        leftIcon={<Key size={18} />}
                      >
                        Change Password
                      </Button>
                    </FormActions>
                  </form>
                </CardBody>
              </Card>

              <Card style={{ marginTop: "var(--Space-6)" }}>
                <CardHeader>Sign Out</CardHeader>
                <CardBody>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: "var(--Font-Weight-Medium)",
                          marginBottom: "var(--Space-1)",
                        }}
                      >
                        Sign out of your account
                      </div>
                      <div
                        style={{
                          fontSize: "var(--Font-Size-SM)",
                          color: "var(--Color-Text-Subtle)",
                        }}
                      >
                        You will be redirected to the login page
                      </div>
                    </div>
                    <Button
                      variant="danger"
                      onClick={() => setShowLogoutModal(true)}
                      leftIcon={<LogOut size={18} />}
                    >
                      Sign Out
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </TabPanel>

            <TabPanel id="sessions" activeTab={activeTab}>
              <Card>
                <CardHeader>Active Sessions</CardHeader>
                <CardBody>
                  {isLoadingSessions ? (
                    <EmptyState>
                      <LoadingSpinner size={24} />
                      <div style={{ marginTop: "var(--Space-2)" }}>
                        Loading sessions...
                      </div>
                    </EmptyState>
                  ) : sessions.length === 0 ? (
                    <EmptyState>
                      <Monitor size={40} style={{ marginBottom: "var(--Space-2)" }} />
                      <div>No active sessions found</div>
                    </EmptyState>
                  ) : (
                    <>
                      <SessionList>
                        {sessions.map((session, index) => (
                          <SessionItem key={session.id}>
                            <SessionIcon>
                              {getDeviceIcon(session.deviceInfo)}
                            </SessionIcon>
                            <SessionInfo>
                              <SessionDevice>
                                {getDeviceName(session.userAgent, session.deviceInfo)}
                                {index === 0 && (
                                  <CurrentBadge>
                                    <CheckCircle size={10} />
                                    Current
                                  </CurrentBadge>
                                )}
                              </SessionDevice>
                              <SessionMeta>
                                {session.ipAddress && `IP: ${session.ipAddress} • `}
                                Last active: {formatDate(session.lastUsedAt || session.createdAt)}
                              </SessionMeta>
                            </SessionInfo>
                            <SessionActions>
                              {index !== 0 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRevokeSession(session.id)}
                                  isLoading={isRevokingSession === session.id}
                                  leftIcon={<Trash2 size={16} />}
                                >
                                  Revoke
                                </Button>
                              )}
                            </SessionActions>
                          </SessionItem>
                        ))}
                      </SessionList>

                      {sessions.length > 1 && (
                        <LogoutAllSection>
                          <LogoutAllInfo>
                            <LogoutAllTitle>
                              Sign out from all other devices
                            </LogoutAllTitle>
                            <LogoutAllDescription>
                              This will sign you out from all devices except the current one.
                              You may need to sign in again on those devices.
                            </LogoutAllDescription>
                          </LogoutAllInfo>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={handleLogoutAll}
                            isLoading={isLoggingOutAll}
                            leftIcon={<LogOut size={16} />}
                          >
                            Sign Out All
                          </Button>
                        </LogoutAllSection>
                      )}
                    </>
                  )}
                </CardBody>
              </Card>
            </TabPanel>
          </Tabs>
        </div>
      </ProfileGrid>

      <LogoutConfirmationModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
        isLoading={isLoggingOut}
      />
    </>
  );
};

export default Profile;

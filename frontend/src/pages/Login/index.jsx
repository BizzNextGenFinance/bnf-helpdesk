import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import styled from "styled-components";
import { Mail, Lock, AlertCircle, Check } from "lucide-react";
import { login, clearAuthError } from "../../common/redux/actions/authActions";
import Button from "../../common/components/Button";
import Input from "../../common/components/Input";
import PasswordInput from "../../common/components/Input/PasswordInput";
import { H1, H2, Body1, Form, Alert } from "../../common/components/global-styled-components";

const PageContainer = styled.div`
  display: flex;
  min-height: 100vh;
`;

const LeftPanel = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--Space-12);
  background: var(--Color-Background-Default);
`;

const RightPanel = styled.div`
  flex: 1;
  display: none;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--Color-Action-Primary) 0%, var(--Color-Action-Primary-Hover) 100%);
  color: var(--Color-Text-Inverse);
  padding: var(--Space-12);

  @media (min-width: 1024px) {
    display: flex;
  }
`;

const LoginCard = styled.div`
  width: 100%;
  max-width: 400px;
  animation: fadeInUp 0.4s ease-out;

  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  margin-bottom: var(--Space-8);
`;

const LogoIcon = styled.div`
  width: 48px;
  height: 48px;
  background: var(--Color-Action-Primary);
  border-radius: var(--Radius-XL);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--Color-Text-Inverse);
  font-weight: var(--Font-Weight-Bold);
  font-size: var(--Font-Size-2XL);
`;

const LogoText = styled.div`
  font-size: var(--Font-Size-3XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
`;

const Title = styled(H1)`
  font-size: 28px;
  margin-bottom: var(--Space-2);
`;

const Subtitle = styled(Body1)`
  color: var(--Color-Text-Subtle);
  font-size: var(--Font-Size-LG);
  margin-bottom: var(--Space-8);
`;

const LoginForm = styled(Form)`
  gap: var(--Space-5);
`;

const ErrorAlert = styled(Alert)`
  margin-bottom: var(--Space-4);
`;

const BrandContent = styled.div`
  max-width: 480px;
  text-align: center;
`;

const BrandTitle = styled(H2)`
  font-size: 36px;
  color: inherit;
  margin-bottom: var(--Space-4);
`;

const BrandDescription = styled(Body1)`
  color: inherit;
  font-size: var(--Font-Size-XL);
  opacity: 0.9;
  line-height: 1.6;
`;

const FeatureList = styled.ul`
  list-style: none;
  padding: 0;
  margin: var(--Space-8) 0 0 0;
  text-align: left;
`;

const FeatureItem = styled.li`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-3) 0;
  font-size: var(--Font-Size-MD);
`;

const FeatureIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: var(--Color-Overlay-Light);
  border-radius: var(--Radius-Full);
  flex-shrink: 0;
`;

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formErrors, setFormErrors] = useState({});

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, error } = useSelector((state) => state.auth);

  const validate = () => {
    const errors = {};
    if (!email) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = "Please enter a valid email";
    }
    if (!password) {
      errors.password = "Password is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(clearAuthError());

    if (!validate()) return;

    try {
      const result = await dispatch(login(email, password));
      const from = location.state?.from?.pathname;
      const role = result.user?.role?.toUpperCase();

      let redirectTo = from || "/";
      if (!from) {
        switch (role) {
          case "ADMIN":
            redirectTo = "/admin";
            break;
          case "GRO":
            redirectTo = "/gro";
            break;
          default:
            redirectTo = "/agent";
        }
      }

      navigate(redirectTo, { replace: true });
    } catch (err) {
      // Error handled by reducer
    }
  };

  return (
    <PageContainer>
      <LeftPanel>
        <LoginCard>
          <Logo>
            <LogoIcon>BH</LogoIcon>
            <LogoText>BNF Helpdesk</LogoText>
          </Logo>

          <Title>Welcome back</Title>
          <Subtitle>Sign in to your account to continue</Subtitle>

          {error && (
            <ErrorAlert>
              <AlertCircle size={20} />
              {error}
            </ErrorAlert>
          )}

          <LoginForm onSubmit={handleSubmit}>
            <Input
              type="email"
              label="Email"
              placeholder="Enter your email"
              leftIcon={<Mail size={18} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={formErrors.email}
            />

            <PasswordInput
              label="Password"
              placeholder="Enter your password"
              leftIcon={<Lock size={18} />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={formErrors.password}
            />

            <Button type="submit" fullWidth isLoading={isLoading}>
              Sign In
            </Button>
          </LoginForm>
        </LoginCard>
      </LeftPanel>

      <RightPanel>
        <BrandContent>
          <BrandTitle>AI-First Customer Service</BrandTitle>
          <BrandDescription>
            Streamline your customer support with intelligent automation, real-time
            analytics, and seamless omnichannel communication.
          </BrandDescription>

          <FeatureList>
            <FeatureItem>
              <FeatureIcon><Check size={14} /></FeatureIcon>
              Intelligent case routing & prioritization
            </FeatureItem>
            <FeatureItem>
              <FeatureIcon><Check size={14} /></FeatureIcon>
              Real-time SLA monitoring
            </FeatureItem>
            <FeatureItem>
              <FeatureIcon><Check size={14} /></FeatureIcon>
              AI-powered response suggestions
            </FeatureItem>
            <FeatureItem>
              <FeatureIcon><Check size={14} /></FeatureIcon>
              Comprehensive reporting & analytics
            </FeatureItem>
          </FeatureList>
        </BrandContent>
      </RightPanel>
    </PageContainer>
  );
};

export default LoginPage;

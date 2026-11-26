import { useState, useEffect, useRef } from "react";
import styled from "styled-components";
import { Send, MessageSquare, CheckCircle, Loader } from "lucide-react";
import socketService from "../../services/socket.service";
import { formatDate } from "../../common/utils/helpers";

// ─── Styled Components ────────────────────────────────────────────────────────

const PageWrapper = styled.div`
  min-height: 100vh;
  background: var(--Color-Background-Root);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--Space-4);
`;

const ChatCard = styled.div`
  width: 100%;
  max-width: 480px;
  background: var(--Color-Background-Default);
  border-radius: var(--Radius-XL);
  box-shadow: var(--Shadow-XL);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  height: 90vh;
  max-height: 700px;
`;

const ChatHeader = styled.div`
  background: var(--Color-Action-Primary);
  color: var(--Color-Text-Inverse);
  padding: var(--Space-4) var(--Space-5);
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  flex-shrink: 0;
`;

const HeaderIcon = styled.div`
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const HeaderInfo = styled.div`
  flex: 1;
`;

const HeaderTitle = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Bold);
`;

const HeaderSubtitle = styled.div`
  font-size: var(--Font-Size-XS);
  opacity: 0.8;
`;

const StepContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: var(--Space-5);
  display: flex;
  flex-direction: column;
  gap: var(--Space-4);
`;

const StepTitle = styled.h2`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

const StepDescription = styled.p`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  margin: 0;
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-1);
`;

const Label = styled.label`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Default);
`;

const Input = styled.input`
  padding: var(--Space-3);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-MD);
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Default);
  background: var(--Color-Background-Subtle);
  transition: border-color 0.2s;

  &:focus {
    outline: none;
    border-color: var(--Color-Action-Primary);
    box-shadow: 0 0 0 2px var(--Color-Action-Primary-Light);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const OtpInput = styled(Input)`
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Bold);
  letter-spacing: 0.5em;
  text-align: center;
`;

const SubmitButton = styled.button`
  width: 100%;
  padding: var(--Space-3);
  background: var(--Color-Action-Primary);
  color: var(--Color-Text-Inverse);
  border: none;
  border-radius: var(--Radius-MD);
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  cursor: pointer;
  transition: background 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--Space-2);

  &:hover:not(:disabled) {
    background: var(--Color-Action-Primary-Hover);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const ErrorText = styled.div`
  color: var(--Color-Status-Error);
  font-size: var(--Font-Size-SM);
  padding: var(--Space-2) var(--Space-3);
  background: var(--Color-Status-Error-Light);
  border-radius: var(--Radius-SM);
`;

const CaseCreatedBanner = styled.div`
  background: var(--Color-Status-Success-Light);
  border: 1px solid var(--Color-Status-Success-Border);
  border-radius: var(--Radius-MD);
  padding: var(--Space-3);
  margin: var(--Space-3) var(--Space-4) 0;
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Status-Success);
  font-weight: var(--Font-Weight-Medium);
  flex-shrink: 0;
`;

const MessagesArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: var(--Space-4);
  display: flex;
  flex-direction: column;
  gap: var(--Space-3);
`;

const MessageBubble = styled.div`
  max-width: 80%;
  padding: var(--Space-3);
  border-radius: var(--Radius-LG);
  font-size: var(--Font-Size-SM);
  line-height: var(--Line-Height-Normal);
  word-break: break-word;

  ${({ $isCustomer }) =>
    $isCustomer
      ? `
    align-self: flex-end;
    background: var(--Color-Action-Primary);
    color: var(--Color-Text-Inverse);
    border-bottom-right-radius: var(--Radius-SM);
  `
      : `
    align-self: flex-start;
    background: var(--Color-Background-Subtle);
    color: var(--Color-Text-Default);
    border: 1px solid var(--Color-Border-Default);
    border-bottom-left-radius: var(--Radius-SM);
  `}
`;

const MessageMeta = styled.div`
  font-size: var(--Font-Size-XS);
  opacity: 0.7;
  margin-top: var(--Space-1);
  text-align: ${({ $isCustomer }) => ($isCustomer ? "right" : "left")};
  color: var(--Color-Text-Muted);
`;

const ResolvedBanner = styled.div`
  margin: var(--Space-3) var(--Space-4);
  padding: var(--Space-3);
  background: var(--Color-Status-Success-Light);
  border-radius: var(--Radius-MD);
  text-align: center;
  font-size: var(--Font-Size-SM);
  color: var(--Color-Status-Success);
  font-weight: var(--Font-Weight-Medium);
  flex-shrink: 0;
`;

const InputRow = styled.div`
  display: flex;
  gap: var(--Space-2);
  padding: var(--Space-3);
  border-top: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Default);
  flex-shrink: 0;
`;

const MessageInput = styled.textarea`
  flex: 1;
  padding: var(--Space-2) var(--Space-3);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-MD);
  font-size: var(--Font-Size-SM);
  font-family: var(--Font-Family-Primary);
  color: var(--Color-Text-Default);
  background: var(--Color-Background-Subtle);
  resize: none;
  min-height: 40px;
  max-height: 100px;

  &:focus {
    outline: none;
    border-color: var(--Color-Action-Primary);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const SendButton = styled.button`
  width: 40px;
  height: 40px;
  background: var(--Color-Action-Primary);
  color: white;
  border: none;
  border-radius: var(--Radius-MD);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.15s;

  &:hover:not(:disabled) {
    background: var(--Color-Action-Primary-Hover);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

// ─── API Helpers ──────────────────────────────────────────────────────────────

const API_BASE = import.meta.env?.VITE_API_BASE_URL || "";

async function apiPost(path, body, token = null) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || "Request failed");
  return data;
}

async function apiGet(path, token = null) {
  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { headers, credentials: "include" });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || "Request failed");
  return data;
}

// ─── Main Component ───────────────────────────────────────────────────────────

const DEMO_CATEGORY_ID = "cccccccc-0000-0000-0000-000000000001";

export const WebChat = () => {
  const [step, setStep] = useState("identify"); // identify | verify | chat
  const [form, setForm] = useState({ name: "", mobile: "", subject: "" });
  const [otp, setOtp] = useState("");
  const [customerToken, setCustomerToken] = useState(() =>
    sessionStorage.getItem("customer_token")
  );
  const [customer, setCustomer] = useState(() => {
    const stored = sessionStorage.getItem("customer_info");
    return stored ? JSON.parse(stored) : null;
  });
  const [caseData, setCaseData] = useState(() => {
    const stored = sessionStorage.getItem("customer_case");
    return stored ? JSON.parse(stored) : null;
  });
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  // Keep stable refs so async callbacks always see latest values
  const tokenRef = useRef(customerToken);
  const caseRef = useRef(caseData);
  useEffect(() => { tokenRef.current = customerToken; }, [customerToken]);
  useEffect(() => { caseRef.current = caseData; }, [caseData]);

  // Resume session if token + case already exist (page refresh)
  useEffect(() => {
    if (customerToken && caseData) {
      setStep("chat");
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load messages from server — always replaces state with canonical list
  const loadMessages = async (caseId, token) => {
    const id = caseId || caseRef.current?.id;
    const t = token || tokenRef.current;
    if (!id || !t) return;
    try {
      const res = await apiGet(`/api/v1/cases/${id}/messages`, t);
      const list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      setMessages(list);
    } catch {
      // non-fatal
    }
  };

  // Add a single message to state without duplicates
  const addMessage = (msg) => {
    setMessages((prev) => {
      if (msg.id && prev.some((m) => m.id === msg.id)) return prev;
      // Replace a matching temp message (same local- id means nothing matched above,
      // but replace any temp with same content if only one temp exists)
      return [...prev.filter((m) => !(String(m.id).startsWith("local-") && m.content === msg.content)), msg];
    });
  };

  // Socket setup whenever we enter the chat step
  useEffect(() => {
    if (step !== "chat" || !caseData) return;

    const caseId = caseData.id;
    const token = customerToken;

    // Connect (no-op if already connected)
    const socket = socketService.connect(token);

    // Join room on connect/reconnect to ensure real-time message delivery
    const joinRoom = () => socketService.joinCaseRoom(caseId);

    // Join immediately if already connected, otherwise wait for connect
    if (socket.connected) {
      joinRoom();
    }
    socket.on("connect", joinRoom);

    // Load messages via HTTP immediately — no socket dependency
    loadMessages(caseId, token);

    const unsubMsg = socketService.onNewMessage((data) => {
      if (data.caseId === caseId) addMessage(data);
    });

    const unsubCase = socketService.onCaseUpdated((data) => {
      if (data.id === caseId) {
        setCaseData((prev) => ({ ...prev, ...data }));
      }
    });

    return () => {
      socket.off("connect", joinRoom);
      socketService.leaveCaseRoom(caseId);
      unsubMsg();
      unsubCase();
    };
  }, [step, caseData?.id, customerToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Step 1: Request OTP ───────────────────────────────────────────────────
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim() || !form.mobile.trim() || !form.subject.trim()) {
      setError("All fields are required");
      return;
    }
    setIsLoading(true);
    try {
      await apiPost("/api/v1/auth/customer/request-otp", {
        mobile: form.mobile,
        name: form.name,
      });
      setStep("verify");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Step 2: Verify OTP → create case → enter chat ────────────────────────
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (otp.length !== 6) {
      setError("Please enter the 6-digit OTP");
      return;
    }
    setIsLoading(true);
    try {
      const authRes = await apiPost("/api/v1/auth/customer/verify-otp", {
        mobile: form.mobile,
        otp,
        name: form.name,
      });

      const token = authRes.data.token;
      const customerInfo = authRes.data.customer;

      const caseRes = await apiPost(
        "/api/v1/cases",
        {
          customerId: customerInfo.id,
          customerName: customerInfo.name,
          customerMobile: customerInfo.mobile,
          categoryId: DEMO_CATEGORY_ID,
          channel: "WEB_CHAT",
          subject: form.subject,
        },
        token
      );

      const createdCase = caseRes.data;

      // Send the subject as the first message
      await apiPost(
        `/api/v1/cases/${createdCase.id}/messages`,
        { content: form.subject, isInternal: false },
        token
      );

      sessionStorage.setItem("customer_token", token);
      sessionStorage.setItem("customer_info", JSON.stringify(customerInfo));
      sessionStorage.setItem("customer_case", JSON.stringify(createdCase));

      tokenRef.current = token;
      caseRef.current = createdCase;

      setCustomerToken(token);
      setCustomer(customerInfo);
      setCaseData(createdCase);
      // Seed the initial message immediately — loadMessages will confirm with real data
      setMessages([{
        id: `local-${Date.now()}`,
        content: form.subject,
        senderType: "CUSTOMER",
        createdAt: new Date().toISOString(),
        sender: null,
      }]);
      setStep("chat");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Step 3: Send message ──────────────────────────────────────────────────
  const handleSendMessage = async () => {
    if (!messageText.trim() || !caseData) return;
    const content = messageText.trim();
    const tempId = `local-${Date.now()}`;

    // Optimistic update — show immediately
    setMessages((prev) => [
      ...prev,
      { id: tempId, content, senderType: "CUSTOMER", createdAt: new Date().toISOString(), sender: null },
    ]);
    setMessageText("");

    try {
      await apiPost(
        `/api/v1/cases/${caseData.id}/messages`,
        { content, isInternal: false },
        customerToken
      );
      // Refresh from server to replace temp ID with real one
      setTimeout(() => loadMessages(caseData.id, customerToken), 300);
    } catch {
      // Remove optimistic message and restore input on failure
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setMessageText(content);
    }
  };

  const handleMessageKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const isCaseClosed = ["RESOLVED", "CLOSED"].includes(caseData?.status);

  return (
    <PageWrapper>
      <ChatCard>
        <ChatHeader>
          <HeaderIcon>
            <MessageSquare size={20} />
          </HeaderIcon>
          <HeaderInfo>
            <HeaderTitle>BNF Finance Support</HeaderTitle>
            <HeaderSubtitle>
              {step === "chat" && caseData
                ? `Case: ${caseData.caseNumber} · ${caseData.status}`
                : "We typically reply within minutes"}
            </HeaderSubtitle>
          </HeaderInfo>
        </ChatHeader>

        {/* Step 1: Identify */}
        {step === "identify" && (
          <StepContainer as="form" onSubmit={handleRequestOtp}>
            <div>
              <StepTitle>Start a conversation</StepTitle>
              <StepDescription>
                Enter your details to get started. We&apos;ll send an OTP to verify your mobile
                number.
              </StepDescription>
            </div>
            {error && <ErrorText>{error}</ErrorText>}
            <FormGroup>
              <Label htmlFor="name">Your Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Rahul Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={isLoading}
              />
            </FormGroup>
            <FormGroup>
              <Label htmlFor="mobile">Mobile Number</Label>
              <Input
                id="mobile"
                type="tel"
                placeholder="9999999999"
                maxLength={10}
                value={form.mobile}
                onChange={(e) =>
                  setForm({ ...form, mobile: e.target.value.replace(/\D/g, "") })
                }
                disabled={isLoading}
              />
            </FormGroup>
            <FormGroup>
              <Label htmlFor="subject">How can we help you?</Label>
              <Input
                id="subject"
                type="text"
                placeholder="e.g. EMI payment not reflected"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                disabled={isLoading}
              />
            </FormGroup>
            <SubmitButton type="submit" disabled={isLoading}>
              {isLoading ? <Loader size={16} /> : "Send OTP"}
            </SubmitButton>
          </StepContainer>
        )}

        {/* Step 2: Verify OTP */}
        {step === "verify" && (
          <StepContainer as="form" onSubmit={handleVerifyOtp}>
            <div>
              <StepTitle>Verify OTP</StepTitle>
              <StepDescription>
                Enter the 6-digit OTP sent to <strong>{form.mobile}</strong>.<br />
                (For prototype: check the backend terminal)
              </StepDescription>
            </div>
            {error && <ErrorText>{error}</ErrorText>}
            <FormGroup>
              <Label htmlFor="otp">One-Time Password</Label>
              <OtpInput
                id="otp"
                type="text"
                placeholder="000000"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                disabled={isLoading}
                autoFocus
              />
            </FormGroup>
            <SubmitButton type="submit" disabled={isLoading || otp.length !== 6}>
              {isLoading ? <Loader size={16} /> : "Verify & Start Chat"}
            </SubmitButton>
            <SubmitButton
              type="button"
              style={{
                background: "transparent",
                color: "var(--Color-Text-Subtle)",
                border: "1px solid var(--Color-Border-Default)",
              }}
              onClick={() => {
                setStep("identify");
                setError("");
                setOtp("");
              }}
            >
              Back
            </SubmitButton>
          </StepContainer>
        )}

        {/* Step 3: Chat */}
        {step === "chat" && (
          <>
            {caseData && (
              <CaseCreatedBanner>
                <CheckCircle size={16} />
                Case {caseData.caseNumber} created · An agent will respond shortly
              </CaseCreatedBanner>
            )}

            <MessagesArea>
              {messages.map((msg, i) => {
                const isCustomer = msg.senderType === "CUSTOMER";
                return (
                  <div key={msg.id || i}>
                    <MessageBubble $isCustomer={isCustomer}>{msg.content}</MessageBubble>
                    <MessageMeta $isCustomer={isCustomer}>
                      {isCustomer ? "You" : msg.sender?.name || "Agent"} ·{" "}
                      {formatDate(msg.createdAt, "relative")}
                    </MessageMeta>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </MessagesArea>

            {isCaseClosed && (
              <ResolvedBanner>
                Your case has been resolved. Thank you for contacting BNF Finance.
              </ResolvedBanner>
            )}

            <InputRow>
              <MessageInput
                placeholder={isCaseClosed ? "This case is closed" : "Type your message..."}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={handleMessageKeyDown}
                disabled={isCaseClosed}
                rows={1}
              />
              <SendButton
                onClick={handleSendMessage}
                disabled={!messageText.trim() || isCaseClosed}
              >
                <Send size={16} />
              </SendButton>
            </InputRow>
          </>
        )}
      </ChatCard>
    </PageWrapper>
  );
};

export default WebChat;

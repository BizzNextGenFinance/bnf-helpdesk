import { useSelector, useDispatch } from "react-redux";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { removeToast } from "../../redux/actions/uiActions";
import { IconButton, getStatusDotColor } from "../global-styled-components";

// Helper function for toast type colors (reusable)
const getToastColor = (type) => {
  switch (type) {
    case "success": return "var(--Color-Status-Success)";
    case "error": return "var(--Color-Action-Danger)";
    case "warning": return "var(--Color-Status-Warning)";
    default: return "var(--Color-Action-Primary)";
  }
};

const ToastContainer = styled.div`
  position: fixed;
  top: var(--Space-4);
  right: var(--Space-4);
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
  z-index: 2000;
  max-width: 400px;
`;

const ToastItem = styled.div`
  display: flex;
  align-items: flex-start;
  gap: var(--Space-3);
  padding: var(--Space-3) var(--Space-4);
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-left: 4px solid ${({ type }) => getToastColor(type)};
  border-radius: var(--Radius-LG);
  box-shadow: var(--Shadow-LG);
  animation: slideIn 0.2s ease;
`;

const ToastIconWrapper = styled.div`
  display: flex;
  color: ${({ type }) => getToastColor(type)};
`;

const Content = styled.div`
  flex: 1;
`;

const Title = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
`;

const Message = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  margin-top: 2px;
`;

const getIcon = (type) => {
  const size = 20;
  switch (type) { 
    case "success": return <CheckCircle size={size} />;
    case "error": return <AlertCircle size={size} />;
    case "warning": return <AlertTriangle size={size} />;
    default: return <Info size={size} />;
  }
};

const ToastItemComponent = ({ toast, onClose }) => {
  return (
    <ToastItem type={toast.type}>
      <ToastIconWrapper type={toast.type}>{getIcon(toast.type)}</ToastIconWrapper>
      <Content>
        <Title>{toast.title}</Title>
        {toast.message && <Message>{toast.message}</Message>}
      </Content>
      <IconButton onClick={onClose} size="sm">
        <X size={16} />
      </IconButton>
    </ToastItem>
  );
};

export const ToastProvider = () => {
  const dispatch = useDispatch();
  const toasts = useSelector((state) => state.ui.toasts);

  if (toasts.length === 0) return null;

  return createPortal(
    <ToastContainer>
      {toasts.map((toast) => (
        <ToastItemComponent
          key={toast.id}
          toast={toast}
          onClose={() => dispatch(removeToast(toast.id))}
        />
      ))}
    </ToastContainer>,
    document.body
  );
};

export default ToastProvider;

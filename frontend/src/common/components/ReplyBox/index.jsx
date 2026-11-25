import { useState, useRef, useEffect } from "react";
import styled, { css } from "styled-components";
import {
  Send,
  Paperclip,
  Lock,
  MessageSquare,
  FileText,
  ChevronDown,
} from "lucide-react";
import Button from "../Button";

const Container = styled.div`
  border-top: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Default);
`;

const ModeToggle = styled.div`
  display: flex;
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const ModeButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--Space-1);
  padding: var(--Space-2) var(--Space-3);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.15s ease;
  color: var(--Color-Text-Subtle);
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;

  ${({ $active, $isPrivate }) =>
    $active &&
    css`
      color: ${$isPrivate ? "var(--Color-Status-Warning)" : "var(--Color-Action-Primary)"};
      border-bottom-color: ${$isPrivate ? "var(--Color-Status-Warning)" : "var(--Color-Action-Primary)"};
    `}

  &:hover {
    background: var(--Color-Background-Hover);
  }
`;

const InputArea = styled.div`
  padding: var(--Space-2);
`;

const TextareaWrapper = styled.div`
  position: relative;
  margin-bottom: var(--Space-2);
`;

const Textarea = styled.textarea`
  width: 100%;
  min-height: 60px;
  max-height: 120px;
  padding: var(--Space-2);
  font-family: var(--Font-Family-Primary);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
  background: var(--Color-Background-Subtle);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-MD);
  resize: none;
  transition: border-color 0.2s, box-shadow 0.2s;

  &:focus {
    outline: none;
    border-color: ${({ $isPrivate }) =>
      $isPrivate ? "var(--Color-Status-Warning)" : "var(--Color-Action-Primary)"};
    box-shadow: 0 0 0 2px ${({ $isPrivate }) =>
      $isPrivate ? "var(--Color-Status-Warning-Light)" : "var(--Color-Action-Primary-Light)"};
  }

  &::placeholder {
    color: var(--Color-Text-Muted);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const PrivateIndicator = styled.div`
  position: absolute;
  top: var(--Space-2);
  right: var(--Space-2);
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  padding: 2px var(--Space-2);
  background: var(--Color-Status-Warning-Light);
  color: var(--Color-Status-Warning);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-SM);
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const LeftActions = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const RightActions = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: transparent;
  border: none;
  border-radius: var(--Radius-MD);
  color: var(--Color-Text-Subtle);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover:not(:disabled) {
    background: var(--Color-Background-Hover);
    color: var(--Color-Text-Bold);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const TemplateDropdown = styled.div`
  position: relative;
`;

const TemplateButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  padding: var(--Space-2) var(--Space-3);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  background: transparent;
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-MD);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: var(--Color-Background-Hover);
    border-color: var(--Color-Border-Bold);
  }
`;

const TemplateMenu = styled.div`
  position: absolute;
  bottom: calc(100% + var(--Space-2));
  left: 0;
  min-width: 200px;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
  box-shadow: var(--Shadow-LG);
  z-index: 10;
  max-height: 200px;
  overflow-y: auto;
`;

const TemplateItem = styled.button`
  display: block;
  width: 100%;
  padding: var(--Space-3);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
  background: transparent;
  border: none;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: var(--Color-Background-Hover);
  }
`;

const TypingIndicator = styled.div`
  padding: var(--Space-2) var(--Space-3);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Muted);
  font-style: italic;
`;

const CharCount = styled.span`
  font-size: var(--Font-Size-XS);
  color: ${({ $over }) => ($over ? "var(--Color-Action-Danger)" : "var(--Color-Text-Muted)")};
`;

export const ReplyBox = ({
  onSend,
  onAttach,
  templates = [],
  disabled = false,
  maxLength = 2000,
  typingUsers = [],
  placeholder = "Type your message...",
}) => {
  const [message, setMessage] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const textareaRef = useRef(null);
  const templateRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (templateRef.current && !templateRef.current.contains(e.target)) {
        setShowTemplates(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSend = () => {
    if (!message.trim() || disabled) return;
    onSend?.({ content: message.trim(), isInternal: isPrivate });
    setMessage("");
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTemplateSelect = (template) => {
    setMessage(template.content);
    setShowTemplates(false);
    textareaRef.current?.focus();
  };

  const isOverLimit = message.length > maxLength;

  return (
    <Container>
      <ModeToggle>
        <ModeButton
          $active={!isPrivate}
          onClick={() => setIsPrivate(false)}
        >
          <MessageSquare size={16} />
          Reply
        </ModeButton>
        <ModeButton
          $active={isPrivate}
          $isPrivate
          onClick={() => setIsPrivate(true)}
        >
          <Lock size={16} />
          Private Note
        </ModeButton>
      </ModeToggle>

      {typingUsers.length > 0 && (
        <TypingIndicator>
          {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
        </TypingIndicator>
      )}

      <InputArea>
        <TextareaWrapper>
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isPrivate ? "Add a private note..." : placeholder}
            disabled={disabled}
            $isPrivate={isPrivate}
          />
          {isPrivate && (
            <PrivateIndicator>
              <Lock size={10} />
              Private
            </PrivateIndicator>
          )}
        </TextareaWrapper>

        <Actions>
          <LeftActions>
            <ActionButton
              onClick={onAttach}
              disabled={disabled}
              title="Attach file"
            >
              <Paperclip size={18} />
            </ActionButton>

            {templates.length > 0 && (
              <TemplateDropdown ref={templateRef}>
                <TemplateButton
                  onClick={() => setShowTemplates(!showTemplates)}
                  disabled={disabled}
                >
                  <FileText size={14} />
                  Templates
                  <ChevronDown size={14} />
                </TemplateButton>
                {showTemplates && (
                  <TemplateMenu>
                    {templates.map((template) => (
                      <TemplateItem
                        key={template.id}
                        onClick={() => handleTemplateSelect(template)}
                      >
                        {template.name}
                      </TemplateItem>
                    ))}
                  </TemplateMenu>
                )}
              </TemplateDropdown>
            )}
          </LeftActions>

          <RightActions>
            <CharCount $over={isOverLimit}>
              {message.length}/{maxLength}
            </CharCount>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Send size={16} />}
              onClick={handleSend}
              disabled={disabled || !message.trim() || isOverLimit}
            >
              {isPrivate ? "Add Note" : "Send"}
            </Button>
          </RightActions>
        </Actions>
      </InputArea>
    </Container>
  );
};

export default ReplyBox;

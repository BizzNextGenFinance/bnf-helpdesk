import { useState, useRef, useEffect } from "react";
import styled, { css } from "styled-components";
import {
  Send,
  Paperclip,
  Lock,
  MessageSquare,
  FileText,
  ChevronDown,
  X,
} from "lucide-react";
import Button from "../Button";
import { formatFileSize } from "../../utils/helpers";

const Container = styled.div`
  border-top: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Default);
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.04);
`;

const ModeToggle = styled.div`
  display: flex;
  gap: var(--Space-1);
  padding: var(--Space-2) var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Subtle);
`;

const ModeButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  background: transparent;
  border: none;
  border-radius: var(--Radius-MD);
  cursor: pointer;
  transition: all 0.15s ease;
  color: var(--Color-Text-Subtle);

  ${({ $active, $isPrivate }) =>
    $active &&
    css`
      color: ${$isPrivate ? "var(--Color-Status-Warning)" : "var(--Color-Action-Primary)"};
      background: ${$isPrivate ? "var(--Color-Status-Warning-Light)" : "var(--Color-Action-Primary-Light)"};
    `}

  &:hover {
    background: ${({ $isPrivate }) =>
      $isPrivate ? "var(--Color-Status-Warning-Light)" : "var(--Color-Action-Primary-Light)"};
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
  min-height: 56px;
  max-height: 140px;
  padding: var(--Space-3);
  font-family: var(--Font-Family-Primary);
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Default);
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
  resize: none;
  transition: all 0.2s ease;
  line-height: 1.5;

  &:focus {
    outline: none;
    border-color: ${({ $isPrivate }) =>
      $isPrivate ? "var(--Color-Status-Warning)" : "var(--Color-Action-Primary)"};
    box-shadow: 0 0 0 3px ${({ $isPrivate }) =>
      $isPrivate ? "var(--Color-Status-Warning-Light)" : "var(--Color-Action-Primary-Light)"};
    background: var(--Color-Background-Default);
  }

  &::placeholder {
    color: var(--Color-Text-Muted);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    background: var(--Color-Background-Subtle);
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

const SelectedFileContainer = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-2) var(--Space-3);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-MD);
  margin-bottom: var(--Space-2);
`;

const FileIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: var(--Color-Action-Primary-Light);
  color: var(--Color-Action-Primary);
  border-radius: var(--Radius-SM);
  flex-shrink: 0;
`;

const FileInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const FileName = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Default);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const FileSizeText = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
`;

const RemoveFileButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: transparent;
  border: none;
  border-radius: var(--Radius-SM);
  color: var(--Color-Text-Muted);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: var(--Color-Background-Hover);
    color: var(--Color-Action-Danger);
  }
`;

const AttachButtonDisabledHint = styled.div`
  position: absolute;
  bottom: calc(100% + var(--Space-1));
  left: 50%;
  transform: translateX(-50%);
  padding: var(--Space-1) var(--Space-2);
  background: var(--Color-Background-Inverse);
  color: var(--Color-Text-Inverse);
  font-size: var(--Font-Size-XS);
  border-radius: var(--Radius-SM);
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s ease;
`;

const AttachButtonWrapper = styled.div`
  position: relative;

  &:hover ${AttachButtonDisabledHint} {
    opacity: ${({ $showHint }) => ($showHint ? 1 : 0)};
  }
`;

export const ReplyBox = ({
  onSend,
  onAttach,
  onTyping,
  selectedFile,
  onFileSelect,
  onFileClear,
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
  const fileInputRef = useRef(null);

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
    onSend?.({ content: message.trim(), isInternal: isPrivate, file: selectedFile });
    setMessage("");
    onFileClear?.();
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

  const handleAttachClick = () => {
    if (!message.trim()) return;
    if (onAttach) {
      onAttach();
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const MAX_SIZE = 5 * 1024 * 1024; // 5MB
      if (file.size > MAX_SIZE) {
        alert("File size exceeds 5MB limit. Please select a smaller file.");
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        return;
      }
      if (file.type !== "application/pdf") {
        alert("Only PDF files are allowed.");
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        return;
      }
      onFileSelect?.(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const isOverLimit = message.length > maxLength;
  const canAttach = message.trim().length > 0;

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
        {selectedFile && (
          <SelectedFileContainer>
            <FileIcon>
              <FileText size={16} />
            </FileIcon>
            <FileInfo>
              <FileName title={selectedFile.name}>{selectedFile.name}</FileName>
              <FileSizeText>{formatFileSize(selectedFile.size)}</FileSizeText>
            </FileInfo>
            <RemoveFileButton onClick={onFileClear} title="Remove file">
              <X size={14} />
            </RemoveFileButton>
          </SelectedFileContainer>
        )}

        <TextareaWrapper>
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              onTyping?.();
            }}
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

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />

        <Actions>
          <LeftActions>
            <AttachButtonWrapper $showHint={!canAttach && !disabled}>
              <ActionButton
                onClick={handleAttachClick}
                disabled={disabled || !canAttach}
                title={canAttach ? "Attach file" : "Type a message first to attach a file"}
              >
                <Paperclip size={18} />
              </ActionButton>
              {!canAttach && !disabled && (
                <AttachButtonDisabledHint>
                  Type a message first
                </AttachButtonDisabledHint>
              )}
            </AttachButtonWrapper>

            {Array.isArray(templates) && templates.length > 0 && (
              <TemplateDropdown ref={templateRef}>
                <TemplateButton
                  onClick={() => setShowTemplates(!showTemplates)}
                  onKeyDown={(e) => { if (e.key === "Escape") setShowTemplates(false); }}
                  aria-haspopup="menu"
                  aria-expanded={showTemplates}
                  disabled={disabled}
                >
                  <FileText size={14} />
                  Templates
                  <ChevronDown size={14} />
                </TemplateButton>
                {showTemplates && (
                  <TemplateMenu role="menu">
                    {templates.map((template) => (
                      <TemplateItem
                        key={template.id}
                        role="menuitem"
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

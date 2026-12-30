import { useMemo } from "react";
import styled from "styled-components";
import { Lock } from "lucide-react";
import ReactMarkdown from "react-markdown";
import Avatar from "../Avatar";
import { formatDate } from "../../utils/helpers";

// Pre-process content to convert inline bullet characters to proper markdown lists
const formatMarkdownContent = (content) => {
  if (!content) return "";

  // Convert inline bullet characters (•) to proper markdown list items
  // Pattern: "• text" at start of line or after space becomes "\n- text"
  let formatted = content
    // First, ensure bullets at line start become list items
    .replace(/^[•]\s*/gm, "- ")
    // Convert inline bullets (preceded by space or punctuation) to new list items
    .replace(/\s+[•]\s+/g, "\n- ")
    // Handle "Key Issues:" style labels followed by bullets
    .replace(/:\s*-\s+/g, ":\n- ");

  return formatted;
};

const Card = styled.div`
  background: var(--Color-Status-Success-Light, #dcfce7);
  border: 1px dashed var(--Color-Status-Success-Border, #22c55e);
  border-radius: var(--Radius-LG);
  padding: var(--Space-3);
  width: 650px;
  max-width: 90%;
  animation: noteSlideIn 0.2s ease-out;

  @keyframes noteSlideIn {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const Label = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Status-Success, #16a34a);
  font-weight: var(--Font-Weight-Medium);
  margin-bottom: var(--Space-2);
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  margin-bottom: var(--Space-2);
`;

const Author = styled.span`
  font-weight: var(--Font-Weight-Medium);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
`;

const Timestamp = styled.span`
  color: var(--Color-Text-Muted);
  font-size: var(--Font-Size-XS);
  margin-left: auto;
`;

const Content = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
  line-height: 1.5;

  > *:first-child {
    margin-top: 0;
  }
  > *:last-child {
    margin-bottom: 0;
  }

  p {
    margin: 0 0 0.5em 0;
    &:last-child {
      margin-bottom: 0;
    }
  }

  strong {
    font-weight: 600;
  }

  em {
    font-style: italic;
  }

  ul, ol {
    margin: 0.5em 0;
    padding-left: 1.5em;
  }

  li {
    margin: 0.25em 0;
  }

  code {
    font-family: "SF Mono", Monaco, Consolas, monospace;
    font-size: 0.9em;
    padding: 0.1em 0.3em;
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.08);
  }

  pre {
    margin: 0.5em 0;
    padding: 0.75em;
    border-radius: 6px;
    overflow-x: auto;
    background: rgba(0, 0, 0, 0.05);

    code {
      padding: 0;
      background: none;
    }
  }

  h1, h2, h3, h4, h5, h6 {
    margin: 0.5em 0 0.25em 0;
    font-weight: 600;
    line-height: 1.3;
    font-size: 1em;
  }

  blockquote {
    margin: 0.5em 0;
    padding-left: 0.75em;
    border-left: 3px solid var(--Color-Status-Success-Border, #22c55e);
    opacity: 0.9;
  }

  hr {
    margin: 0.75em 0;
    border: none;
    border-top: 1px solid var(--Color-Status-Success-Border, #22c55e);
  }

  a {
    color: var(--Color-Action-Primary, #2563eb);
    text-decoration: underline;
    &:hover {
      text-decoration: none;
    }
  }
`;

export const PrivateNoteCard = ({
  content,
  sender,
  timestamp,
  showHeader = true,
}) => {
  const formattedContent = useMemo(() => formatMarkdownContent(content), [content]);

  return (
    <Card>
      <Label>
        <Lock size={12} />
        Private Note
      </Label>
      {showHeader && (
        <Header>
          <Avatar name={sender?.name || "System"} size="xs" />
          <Author>{sender?.name || "System"}</Author>
          <Timestamp>{formatDate(timestamp, "relative")}</Timestamp>
        </Header>
      )}
      <Content>
        <ReactMarkdown>{formattedContent}</ReactMarkdown>
      </Content>
    </Card>
  );
};

export default PrivateNoteCard;

import styled, { css } from "styled-components";
import { Breakpoints } from "../../GlobalStyle";
import { getVariantBgColor, getVariantColor } from "../../common/components/global-styled-components";

// Main 3-column layout
export const DashboardContainer = styled.div`
  display: flex;
  height: 100vh;
  overflow: hidden;
  position: fixed;
  top: 0;
  left: ${({ $sidebarCollapsed }) => $sidebarCollapsed ? "var(--Sidebar-Width-Collapsed)" : "var(--Sidebar-Width)"};
  right: 0;
  bottom: 0;
  transition: left 0.2s ease;
`;

// Left panel - Case List (320px fixed, increased for better content display)
export const CaseListPanel = styled.div`
  width: 340px;
  min-width: 340px;
  max-width: 340px;
  height: calc(100% - var(--Space-6));
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  box-shadow: var(--Shadow-SM);
  display: flex;
  flex-direction: column;
  margin: var(--Space-3);
  overflow: hidden;

  @media (max-width: ${Breakpoints.tablet}) {
    width: 100%;
    margin: 0;
    border-radius: 0;
    border: none;
    height: 100%;
    ${({ $hidden }) =>
      $hidden &&
      css`
        display: none;
      `}
  }
`;

// ============ STATS BAR (KPI Summary) ============

export const StatsContainer = styled.div`
  padding: var(--Space-3);
  padding-top: 0;
`;

export const StatsBar = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--Space-2);
  padding: var(--Space-3);
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
  box-shadow: var(--Shadow-XS);
`;

export const MiniStatCard = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-2) var(--Space-3);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-LG);
  transition: all 0.15s ease;
  cursor: ${({ $clickable }) => $clickable ? "pointer" : "default"};

  &:hover {
    background: var(--Color-Background-Hover);
    ${({ $clickable }) => $clickable && css`
      transform: translateY(-1px);
      box-shadow: var(--Shadow-SM);
    `}
  }
`;

export const MiniStatIcon = styled.div`
  width: 32px;
  height: 32px;
  border-radius: var(--Radius-MD);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: ${({ $variant }) => {
    switch ($variant) {
      case "primary": return "var(--Color-Action-Primary-Light)";
      case "warning": return "var(--Color-Status-Warning-Light)";
      case "success": return "var(--Color-Status-Success-Light)";
      case "danger": return "var(--Color-Action-Danger-Light)";
      default: return "var(--Color-Background-Default)";
    }
  }};
  color: ${({ $variant }) => {
    switch ($variant) {
      case "primary": return "var(--Color-Action-Primary)";
      case "warning": return "var(--Color-Status-Warning)";
      case "success": return "var(--Color-Status-Success)";
      case "danger": return "var(--Color-Action-Danger)";
      default: return "var(--Color-Text-Subtle)";
    }
  }};
`;

export const MiniStatContent = styled.div`
  flex: 1;
  min-width: 0;
`;

export const MiniStatValue = styled.div`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  line-height: 1.2;
`;

export const MiniStatLabel = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ============ CASE LIST CARD WRAPPER ============

export const CaseListCardWrapper = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

// Center panel - Case Detail & Chat
export const CaseDetailPanel = styled.div`
  flex: 1;
  height: calc(100% - var(--Space-6));
  display: flex;
  flex-direction: column;
  background: var(--Color-Background-Default);
  min-width: 0;
  margin: var(--Space-3);
  margin-left: 0;
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  box-shadow: var(--Shadow-SM);
  overflow: hidden;

  @media (max-width: ${Breakpoints.tablet}) {
    margin: 0;
    border-radius: 0;
    border: none;
    height: 100%;
    ${({ $hidden }) =>
      $hidden &&
      css`
        display: none;
      `}
  }
`;

// Right panel - Customer Info (resizable, collapsible)
export const CustomerInfoPanel = styled.div`
  width: ${({ $width }) => $width || 320}px;
  min-width: 280px;
  max-width: 500px;
  height: calc(100% - var(--Space-6));
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  box-shadow: var(--Shadow-SM);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  flex-shrink: 0;
  margin: var(--Space-3);
  margin-left: 0;

  ${({ $collapsed }) =>
    $collapsed &&
    css`
      display: none;
    `}

  @media (max-width: ${Breakpoints.desktop}) {
    position: fixed;
    right: var(--Space-3);
    top: var(--Space-3);
    bottom: var(--Space-3);
    height: auto;
    z-index: 100;
    box-shadow: var(--Shadow-XL);
    width: 320px;
    margin: 0;

    ${({ $collapsed }) =>
      $collapsed &&
      css`
        transform: translateX(calc(100% + var(--Space-3)));
      `}
  }
`;

export const ResizeHandle = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 6px;
  cursor: col-resize;
  background: transparent;
  transition: background 0.15s ease;
  z-index: 10;

  &:hover,
  &.active {
    background: var(--Color-Border-Focus);
  }

  &::before {
    content: "";
    position: absolute;
    left: 2px;
    top: 50%;
    transform: translateY(-50%);
    width: 2px;
    height: 40px;
    background: var(--Color-Border-Default);
    border-radius: 2px;
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  &:hover::before,
  &.active::before {
    opacity: 1;
    background: var(--Color-Border-Focus);
  }
`;

// Customer Panel Content (scrollable area)
export const CustomerPanelContent = styled.div`
  flex: 1;
  overflow-y: auto;
  padding-bottom: var(--Space-4);

  /* Custom scrollbar */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--Color-Border-Default);
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: var(--Color-Border-Bold);
  }
`;

// Panel Headers
export const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-2) var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Default);
  min-height: 44px;
  border-radius: var(--Radius-XL) var(--Radius-XL) 0 0;
  flex-shrink: 0;
`;

export const PanelTitle = styled.h2`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

export const PanelSubtitle = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
`;

// Filter Tabs - Pill Style
export const FilterTabs = styled.div`
  display: flex;
  gap: var(--Space-1);
  padding: var(--Space-2) var(--Space-3);
  background: transparent;
`;

export const FilterTab = styled.button`
  padding: var(--Space-1) var(--Space-3);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  color: ${({ $active }) =>
    $active ? "var(--Color-Action-Primary)" : "var(--Color-Text-Subtle)"};
  background: ${({ $active }) =>
    $active ? "var(--Color-Action-Primary-Light)" : "transparent"};
  border: 1px solid ${({ $active }) =>
    $active ? "var(--Color-Action-Primary)" : "transparent"};
  border-radius: var(--Radius-Full);
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;

  &:hover:not([disabled]) {
    color: var(--Color-Action-Primary);
    background: var(--Color-Action-Primary-Light);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--Color-Action-Primary-Light);
  }
`;

// Search Box - Modern Style
export const SearchContainer = styled.div`
  padding: var(--Space-2) var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Subtle);
`;

export const SearchInput = styled.input`
  width: 100%;
  padding: var(--Space-2) var(--Space-3);
  padding-left: 36px;
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
  background: var(--Color-Background-Subtle);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
  transition: all 0.2s ease;

  &:focus {
    outline: none;
    border-color: var(--Color-Action-Primary);
    background: var(--Color-Background-Default);
    box-shadow: 0 0 0 3px var(--Color-Action-Primary-Light);
  }

  &::placeholder {
    color: var(--Color-Text-Muted);
  }
`;

export const SearchWrapper = styled.div`
  position: relative;

  svg {
    position: absolute;
    left: var(--Space-3);
    top: 50%;
    transform: translateY(-50%);
    color: var(--Color-Text-Muted);
    transition: color 0.15s ease;
  }

  &:focus-within svg {
    color: var(--Color-Action-Primary);
  }
`;

// Case List
export const CaseListContainer = styled.div`
  flex: 1;
  overflow-y: auto;

  /* Custom scrollbar */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--Color-Border-Default);
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: var(--Color-Border-Bold);
  }
`;

// ============ LOADING SKELETON ============

export const SkeletonPulse = styled.div`
  @keyframes skeletonPulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }
  animation: skeletonPulse 1.5s ease-in-out infinite;
`;

export const CaseCardSkeleton = styled(SkeletonPulse)`
  display: flex;
  gap: var(--Space-3);
  padding: var(--Space-3) var(--Space-4);
  border-bottom: 1px solid var(--Color-Border-Subtle);
`;

export const SkeletonAvatar = styled.div`
  width: 40px;
  height: 40px;
  border-radius: var(--Radius-Full);
  background: var(--Color-Border-Default);
  flex-shrink: 0;
`;

export const SkeletonContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
`;

export const SkeletonLine = styled.div`
  height: ${({ $height }) => $height || "14px"};
  width: ${({ $width }) => $width || "100%"};
  background: var(--Color-Border-Default);
  border-radius: var(--Radius-SM);
`;

// Empty State
export const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--Space-8);
  text-align: center;
  color: var(--Color-Text-Muted);

  svg {
    margin-bottom: var(--Space-4);
    opacity: 0.5;
  }
`;

export const EmptyTitle = styled.div`
  font-size: var(--Font-Size-MD);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Subtle);
  margin-bottom: var(--Space-2);
`;

export const EmptyDescription = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Muted);
`;

export const ErrorState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--Space-8);
  text-align: center;
  color: var(--Color-Error);

  svg {
    margin-bottom: var(--Space-4);
  }
`;

export const RetryButton = styled.button`
  margin-top: var(--Space-4);
  padding: var(--Space-2) var(--Space-4);
  background: var(--Color-Primary);
  color: white;
  border: none;
  border-radius: var(--Radius-MD);
  cursor: pointer;
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);

  &:hover {
    background: var(--Color-Primary-Hover);
  }
`;

// Chat Area
export const ChatContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

export const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: var(--Space-4) var(--Space-4);
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);

  /* Custom scrollbar */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--Color-Border-Default);
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: var(--Color-Border-Bold);
  }
`;

export const DateDivider = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  margin: var(--Space-5) 0 var(--Space-4) 0;
`;

export const DateLabel = styled.span`
  font-size: 11px;
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Muted);
  white-space: nowrap;
  padding: 5px 12px;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Subtle);
  border-radius: var(--Radius-Full);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  text-transform: uppercase;
  letter-spacing: 0.03em;
`;

// Detail Header
export const DetailHeader = styled.div`
  display: flex;
  align-items: center;
  padding: var(--Space-3) var(--Space-4);
  border-bottom: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Default);
  gap: var(--Space-3);
  min-height: 56px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
`;

export const DetailHeaderInfo = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

export const CaseNumber = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  font-weight: var(--Font-Weight-Medium);
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

export const CustomerName = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const DetailHeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
`;

// Tabs
export const TabsContainer = styled.div`
  display: flex;
  gap: var(--Space-1);
  border-bottom: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Default);
  padding: var(--Space-2) var(--Space-3);
`;

export const Tab = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: ${({ $active }) =>
    $active ? "var(--Color-Action-Primary)" : "var(--Color-Text-Subtle)"};
  background: ${({ $active }) =>
    $active ? "var(--Color-Action-Primary-Light)" : "transparent"};
  border: none;
  border-radius: var(--Radius-MD);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover:not([disabled]) {
    color: var(--Color-Action-Primary);
    background: var(--Color-Action-Primary-Light);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--Color-Action-Primary-Light);
  }

  svg {
    opacity: ${({ $active }) => ($active ? 1 : 0.6)};
  }
`;

// Customer Panel Sections
export const Section = styled.div`
  padding: var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Default);

  &:last-child {
    border-bottom: none;
  }
`;

export const SectionTitle = styled.div`
  font-size: 10px;
  font-weight: var(--Font-Weight-Semibold);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--Color-Text-Muted);
  margin-bottom: var(--Space-2);
`;

export const InfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: var(--Space-1) 0;
  font-size: var(--Font-Size-XS);

  &:first-child {
    padding-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const InfoLabel = styled.span`
  color: var(--Color-Text-Subtle);
`;

export const InfoValue = styled.span`
  color: var(--Color-Text-Default);
  font-weight: var(--Font-Weight-Medium);
  text-align: right;
  max-width: 60%;
  word-break: break-word;
`;

// History Timeline
export const Timeline = styled.div`
  display: flex;
  flex-direction: column;
`;

export const TimelineItem = styled.div`
  display: flex;
  gap: var(--Space-3);
  padding: var(--Space-3) 0;
  position: relative;

  &:not(:last-child)::before {
    content: "";
    position: absolute;
    left: 11px;
    top: 28px;
    bottom: 0;
    width: 2px;
    background: var(--Color-Border-Default);
  }
`;

export const TimelineIcon = styled.div`
  width: 24px;
  height: 24px;
  border-radius: var(--Radius-Full);
  background: ${({ $variant }) => getVariantBgColor($variant)};
  color: ${({ $variant }) => getVariantColor($variant)};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

export const TimelineContent = styled.div`
  flex: 1;
  min-width: 0;
`;

export const TimelineTitle = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
`;

export const TimelineTime = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  margin-top: var(--Space-1);
`;

// Previous Cases List
export const PreviousCaseItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-2) 0;
  cursor: pointer;
  transition: background 0.15s ease;
  margin: 0 calc(-1 * var(--Space-4));
  padding-left: var(--Space-4);
  padding-right: var(--Space-4);

  &:hover {
    background: var(--Color-Background-Hover);
  }
`;

export const PreviousCaseNumber = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Action-Primary);
  font-weight: var(--Font-Weight-Medium);
`;

// Loading States
export const LoadingContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--Space-8);
`;

export const Spinner = styled.div`
  width: 32px;
  height: 32px;
  border: 3px solid var(--Color-Border-Default);
  border-top-color: var(--Color-Action-Primary);
  border-radius: var(--Radius-Full);
  animation: spin 0.8s linear infinite;

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

// Overlay for mobile
export const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: var(--Color-Overlay);
  z-index: 99;
  display: none;

  @media (max-width: ${Breakpoints.desktop}) {
    ${({ $visible }) =>
      $visible &&
      css`
        display: block;
      `}
  }
`;

// Channel colors helper
const getChannelColor = (channel) => {
  switch (channel) {
    case "WHATSAPP":
      return "var(--Color-Channel-WhatsApp)";
    case "WEB":
      return "var(--Color-Action-Primary)";
    case "PORTAL":
      return "var(--Color-Status-Info)";
    default:
      return "var(--Color-Text-Muted)";
  }
};

// Channel Icon Wrapper
export const ChannelIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  color: ${({ $channel }) => getChannelColor($channel)};
`;

// Tab Content Wrapper (for Notes, History, Attachments tabs)
export const TabContentWrapper = styled.div`
  padding: var(--Space-4);
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;

  /* Hide scrollbar but keep scrolling */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */
  &::-webkit-scrollbar {
    display: none; /* Chrome/Safari */
  }
`;

export const TabContentContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

// Note Item Components (Private Notes Card)
export const NoteCard = styled.div`
  background: var(--Color-Status-Warning-Light, #fef9c3);
  border: 1px dashed var(--Color-Status-Warning-Border, #fbbf24);
  border-radius: var(--Radius-LG);
  padding: var(--Space-3);
  margin-bottom: var(--Space-3);
`;

export const NoteLabel = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Status-Warning, #d97706);
  font-weight: var(--Font-Weight-Medium);
  margin-bottom: var(--Space-2);
`;

export const NoteHeader = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  margin-bottom: var(--Space-2);
`;

export const NoteAuthor = styled.span`
  font-weight: var(--Font-Weight-Medium);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
`;

export const NoteTimestamp = styled.span`
  color: var(--Color-Text-Muted);
  font-size: var(--Font-Size-XS);
  margin-left: auto;
`;

export const NoteContent = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
  line-height: 1.5;

  /* Markdown styling */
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

  hr {
    margin: 0.75em 0;
    border: none;
    border-top: 1px solid var(--Color-Status-Warning-Border, #fbbf24);
  }

  h1, h2, h3, h4, h5, h6 {
    margin: 0.5em 0 0.25em 0;
    font-weight: 600;
    line-height: 1.3;
    font-size: var(--Font-Size-SM);
  }

  blockquote {
    margin: 0.5em 0;
    padding-left: 0.75em;
    border-left: 3px solid var(--Color-Status-Warning-Border, #fbbf24);
    opacity: 0.9;
  }
`;

// History User Info
export const HistoryUserInfo = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
`;

// Attachment Item Components
export const AttachmentItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-3);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-MD);
  margin-bottom: var(--Space-2);
`;

export const AttachmentInfo = styled.div`
  flex: 1;
`;

export const AttachmentName = styled.div`
  font-weight: var(--Font-Weight-Medium);
`;

export const AttachmentMeta = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
`;

// Customer Info Components (for CustomerPanel)
export const CustomerAvatarSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--Space-3);
  margin-bottom: var(--Space-4);
`;

export const CustomerDetails = styled.div`
  text-align: center;
`;

export const CustomerDisplayName = styled.div`
  font-size: var(--Font-Size-MD);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
`;

export const CustomerId = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

export const InfoLabelWithIcon = styled.span`
  display: flex;
  align-items: center;
  color: var(--Color-Text-Subtle);

  svg {
    margin-right: var(--Space-2);
  }
`;

// Hidden button (for mobile back button that shows only on mobile)
export const HiddenBackButton = styled.div`
  display: none;

  @media (max-width: ${Breakpoints.tablet}) {
    display: flex;
  }
`;

// Status badge with margin (for use in headers)
export const HeaderStatusBadge = styled.span`
  margin-left: var(--Space-2);
`;

export const EscalationBanner = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-2) var(--Space-3);
  background: var(--Color-Status-Error-Light);
  border-bottom: 1px solid var(--Color-Status-Error);
  color: var(--Color-Status-Error-Text);
  font-size: var(--Font-Size-SM);

  svg {
    flex-shrink: 0;
  }
`;

export const EscalationLabel = styled.div`
  font-weight: var(--Font-Weight-Medium);
`;

export const EscalationReason = styled.div`
  font-weight: var(--Font-Weight-Regular);
`;

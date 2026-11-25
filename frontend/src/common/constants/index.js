export const USER_ROLES = {
  ADMIN: "ADMIN",
  AGENT: "AGENT",
  SUPERVISOR: "SUPERVISOR",
  GRO: "GRO",
};

export const USER_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
  PENDING_INVITATION: "pending_invitation",
};

export const CASE_STATUS = {
  NEW: "new",
  OPEN: "open",
  PENDING: "pending",
  RESOLVED: "resolved",
  CLOSED: "closed",
};

export const CASE_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
};

export const CHANNELS = {
  WHATSAPP: "whatsapp",
  WEBCHAT: "webchat",
  PORTAL: "portal",
};

export const STATUS_COLORS = {
  active: "success",
  inactive: "error",
  suspended: "warning",
  pending_invitation: "info",
  new: "info",
  open: "warning",
  pending: "default",
  resolved: "success",
  closed: "default",
  ACTIVE: "success",
  INACTIVE: "error",
  SUSPENDED: "warning",
  PENDING_INVITATION: "info",
  NEW: "info",
  OPEN: "warning",
  PENDING: "default",
  RESOLVED: "success",
  CLOSED: "default",
};

export const PRIORITY_COLORS = {
  low: "default",
  medium: "info",
  high: "warning",
  urgent: "error",
};

export const ROLE_COLORS = {
  ADMIN: "error",
  SUPERVISOR: "warning",
  GRO: "info",
  AGENT: "primary",
};

export const DEFAULT_PAGE_SIZE = 10;

export const DATE_FORMAT = {
  SHORT: "DD MMM YYYY",
  LONG: "DD MMMM YYYY, HH:mm",
  TIME: "HH:mm",
};

export default {
  USER_ROLES,
  USER_STATUS,
  CASE_STATUS,
  CASE_PRIORITY,
  CHANNELS,
  STATUS_COLORS,
  PRIORITY_COLORS,
  ROLE_COLORS,
  DEFAULT_PAGE_SIZE,
  DATE_FORMAT,
};

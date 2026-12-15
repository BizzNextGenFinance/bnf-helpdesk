import { CaseStatus } from '../../models/enums';

/**
 * Valid status transitions for Case lifecycle.
 * Each status maps to an array of statuses it can transition to.
 */
export const VALID_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
    [CaseStatus.NEW]: [CaseStatus.ACKNOWLEDGED, CaseStatus.WITHDRAWN],

    [CaseStatus.ACKNOWLEDGED]: [CaseStatus.ASSIGNED, CaseStatus.ESCALATED, CaseStatus.WITHDRAWN],

    [CaseStatus.ASSIGNED]: [
        CaseStatus.IN_PROGRESS,
        CaseStatus.PENDING_APPROVAL,
        CaseStatus.RESOLVED,
        CaseStatus.ESCALATED,
        CaseStatus.WITHDRAWN,
    ],

    [CaseStatus.IN_PROGRESS]: [
        CaseStatus.AWAIT_CUSTOMER,
        CaseStatus.AWAIT_INTERNAL,
        CaseStatus.AWAIT_EXTERNAL,
        CaseStatus.PENDING_APPROVAL,
        CaseStatus.RESOLVED,
        CaseStatus.ESCALATED,
    ],

    [CaseStatus.AWAIT_CUSTOMER]: [
        CaseStatus.IN_PROGRESS,
        CaseStatus.PENDING_APPROVAL,
        CaseStatus.RESOLVED,
        CaseStatus.ESCALATED,
    ],

    [CaseStatus.AWAIT_INTERNAL]: [
        CaseStatus.IN_PROGRESS,
        CaseStatus.PENDING_APPROVAL,
        CaseStatus.ESCALATED,
    ],

    [CaseStatus.AWAIT_EXTERNAL]: [
        CaseStatus.IN_PROGRESS,
        CaseStatus.PENDING_APPROVAL,
        CaseStatus.ESCALATED,
    ],

    [CaseStatus.PENDING_APPROVAL]: [CaseStatus.RESOLVED, CaseStatus.IN_PROGRESS],

    [CaseStatus.ESCALATED]: [CaseStatus.ASSIGNED, CaseStatus.IN_PROGRESS],

    [CaseStatus.RESOLVED]: [CaseStatus.CLOSED, CaseStatus.REOPENED],

    [CaseStatus.CLOSED]: [CaseStatus.REOPENED],

    [CaseStatus.REOPENED]: [
        CaseStatus.IN_PROGRESS,
        CaseStatus.PENDING_APPROVAL,
        CaseStatus.RESOLVED,
    ],

    [CaseStatus.WITHDRAW_REQUESTED]: [CaseStatus.WITHDRAWN, CaseStatus.IN_PROGRESS],

    [CaseStatus.WITHDRAWN]: [],
};

/**
 * Terminal statuses that cannot transition further (except reopen for CLOSED).
 */
export const TERMINAL_STATUSES: CaseStatus[] = [CaseStatus.WITHDRAWN];

/**
 * Statuses that indicate the case is closed/resolved.
 */
export const CLOSED_STATUSES: CaseStatus[] = [
    CaseStatus.CLOSED,
    CaseStatus.WITHDRAWN,
    CaseStatus.RESOLVED,
];

/**
 * Statuses that indicate the case is actively being worked on.
 */
export const ACTIVE_STATUSES: CaseStatus[] = [
    CaseStatus.NEW,
    CaseStatus.ACKNOWLEDGED,
    CaseStatus.ASSIGNED,
    CaseStatus.IN_PROGRESS,
    CaseStatus.AWAIT_CUSTOMER,
    CaseStatus.AWAIT_INTERNAL,
    CaseStatus.AWAIT_EXTERNAL,
    CaseStatus.PENDING_APPROVAL,
    CaseStatus.ESCALATED,
    CaseStatus.REOPENED,
    CaseStatus.WITHDRAW_REQUESTED,
];

/**
 * Statuses that pause SLA timers.
 */
export const SLA_PAUSED_STATUSES: CaseStatus[] = [
    CaseStatus.AWAIT_CUSTOMER,
    CaseStatus.AWAIT_EXTERNAL,
];

/**
 * Check if a status transition is valid.
 * @param fromStatus Current status
 * @param toStatus Target status
 * @returns true if the transition is valid
 */
export function isValidTransition(fromStatus: CaseStatus, toStatus: CaseStatus): boolean {
    const validTargets = VALID_TRANSITIONS[fromStatus];
    return validTargets?.includes(toStatus) ?? false;
}

/**
 * Get all valid transitions from a given status.
 * @param status Current status
 * @returns Array of valid target statuses
 */
export function getValidTransitions(status: CaseStatus): CaseStatus[] {
    return VALID_TRANSITIONS[status] ?? [];
}

/**
 * Check if a status is terminal (no further transitions possible).
 * @param status Status to check
 * @returns true if the status is terminal
 */
export function isTerminalStatus(status: CaseStatus): boolean {
    return TERMINAL_STATUSES.includes(status);
}

/**
 * Check if a status indicates the case is closed/resolved.
 * @param status Status to check
 * @returns true if the case is closed/resolved
 */
export function isClosedStatus(status: CaseStatus): boolean {
    return CLOSED_STATUSES.includes(status);
}

/**
 * Check if a status indicates the case is active.
 * @param status Status to check
 * @returns true if the case is active
 */
export function isActiveStatus(status: CaseStatus): boolean {
    return ACTIVE_STATUSES.includes(status);
}

/**
 * Check if SLA should be paused for a given status.
 * @param status Status to check
 * @returns true if SLA should be paused
 */
export function shouldPauseSla(status: CaseStatus): boolean {
    return SLA_PAUSED_STATUSES.includes(status);
}

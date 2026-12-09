import { env } from '../common/config';
import logger from '../common/logger';
import { Case, CaseStatus } from '../models';
import { caseService } from '../services/CaseService';
import { Op } from 'sequelize';

const workerLogger = logger.child({ context: 'email-handover-worker' });

const INACTIVITY_TIMEOUT_HOURS = 8;
const CHECK_INTERVAL_MS = 15 * 60 * 1000; // Check every 15 minutes

let intervalId: NodeJS.Timeout | null = null;

async function checkInactiveHandovers(): Promise<void> {
    const cutoffTime = new Date(Date.now() - INACTIVITY_TIMEOUT_HOURS * 60 * 60 * 1000);

    workerLogger.debug({ cutoffTime }, 'Checking for inactive email handovers');

    try {
        // Find cases where:
        // 1. humanHandover is true (agent took over via email)
        // 2. lastAgentEmailReplyAt is set and older than 8 hours
        // 3. Case is not closed/resolved
        const inactiveCases = await Case.findAll({
            where: {
                humanHandover: true,
                lastAgentEmailReplyAt: {
                    [Op.lt]: cutoffTime,
                    [Op.ne]: null,
                },
                status: {
                    [Op.notIn]: [CaseStatus.CLOSED, CaseStatus.RESOLVED, CaseStatus.WITHDRAWN],
                },
            },
            attributes: ['id', 'caseNumber', 'assignedTo', 'lastAgentEmailReplyAt'],
        });

        if (inactiveCases.length === 0) {
            workerLogger.debug('No inactive email handovers found');
            return;
        }

        workerLogger.info(
            { count: inactiveCases.length },
            'Found inactive email handovers, reactivating AI'
        );

        for (const caseData of inactiveCases) {
            try {
                if (caseData.assignedTo) {
                    await caseService.leaveCaseHandover(caseData.id, caseData.assignedTo);
                    workerLogger.info(
                        {
                            caseId: caseData.id,
                            caseNumber: caseData.caseNumber,
                            lastReplyAt: caseData.lastAgentEmailReplyAt,
                        },
                        'AI reactivated due to agent email inactivity'
                    );
                }
            } catch (error) {
                workerLogger.error(
                    { error, caseId: caseData.id },
                    'Failed to reactivate AI for case'
                );
            }
        }
    } catch (error) {
        workerLogger.error({ error }, 'Error checking inactive email handovers');
    }
}

export function startEmailHandoverWorker(): void {
    if (intervalId) {
        workerLogger.warn('Email handover worker already running');
        return;
    }

    workerLogger.info(
        { intervalMs: CHECK_INTERVAL_MS, inactivityHours: INACTIVITY_TIMEOUT_HOURS },
        'Starting email handover inactivity worker'
    );

    // Run immediately on start
    checkInactiveHandovers();

    // Then run at regular intervals
    intervalId = setInterval(checkInactiveHandovers, CHECK_INTERVAL_MS);
}

export function stopEmailHandoverWorker(): void {
    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        workerLogger.info('Email handover worker stopped');
    }
}

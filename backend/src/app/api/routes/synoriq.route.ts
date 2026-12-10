/**
 * Synoriq Routes
 *
 * Routes for AI Engine to fetch loan/customer data from Synoriq LMS.
 * These are internal API routes - not exposed to external clients.
 */

import { Router } from 'express';
import { synoriqController } from '../controllers/SynoriqController';

const router = Router();

// Health check
router.get('/health', synoriqController.healthCheck.bind(synoriqController));

// Customer loans (by mobile/customerId)
router.get(
    '/customers/:customerId/loans',
    synoriqController.getCustomerLoans.bind(synoriqController)
);

// Specific loan details
router.get(
    '/customers/:customerId/loans/:loanId',
    synoriqController.getLoanDetails.bind(synoriqController)
);

// EMI schedule for a loan
router.get(
    '/customers/:customerId/loans/:loanId/emi-schedule',
    synoriqController.getEMISchedule.bind(synoriqController)
);

// Overdue details for a loan
router.get(
    '/customers/:customerId/loans/:loanId/overdue',
    synoriqController.getOverdueDetails.bind(synoriqController)
);

// Payment history
router.get(
    '/customers/:customerId/payments',
    synoriqController.getPaymentHistory.bind(synoriqController)
);

export default router;

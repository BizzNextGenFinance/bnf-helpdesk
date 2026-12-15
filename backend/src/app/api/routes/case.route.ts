import { Router } from 'express';
import { caseController } from '../controllers/CaseController';
import { attachmentController } from '../controllers/AttachmentController';
import { requireAuth, requireRole, optionalAuth } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { upload } from '../middlewares/upload';
import {
    createCaseSchema,
    updateCaseSchema,
    listCasesSchema,
    caseIdParamSchema,
    caseNumberParamSchema,
    assignCaseSchema,
    reassignCaseSchema,
    awaitingReasonSchema,
    resolveCaseSchema,
    closeCaseSchema,
    reopenCaseSchema,
    withdrawCaseSchema,
    escalateCaseSchema,
    addNoteSchema,
    addInvestigationNoteSchema,
    updateInvestigationNoteSchema,
    investigationNoteIdParamSchema,
    approveInvestigationNoteSchema,
} from '../validators/caseValidators';
import { UserRole } from '../../models';

const router = Router();

// PROTOTYPE: public case creation — in production this will require OTP-verified customer session
router.post('/', validate(createCaseSchema), caseController.createCase.bind(caseController));

router.get(
    '/',
    requireAuth,
    validate(listCasesSchema),
    caseController.listCases.bind(caseController)
);

router.get(
    '/dashboard/agent',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    caseController.getAgentDashboard.bind(caseController)
);

router.get(
    '/dashboard/gro',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    caseController.getGRODashboard.bind(caseController)
);

// Resolution Approval Workflow - Pending Approvals list (must be before /:id)
router.get(
    '/pending-approvals',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    caseController.getPendingApprovals.bind(caseController)
);

router.get(
    '/number/:caseNumber',
    requireAuth,
    validate(caseNumberParamSchema),
    caseController.getCaseByCaseNumber.bind(caseController)
);

router.get(
    '/:id',
    requireAuth,
    validate(caseIdParamSchema),
    caseController.getCaseById.bind(caseController)
);

router.patch(
    '/:id',
    requireAuth,
    validate(updateCaseSchema),
    caseController.updateCase.bind(caseController)
);

router.post(
    '/:id/takeover',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    caseController.takeover.bind(caseController)
);

router.post(
    '/:id/leave',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    caseController.leaveHandover.bind(caseController)
);

router.post(
    '/:id/acknowledge',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    caseController.acknowledgeCase.bind(caseController)
);

router.post(
    '/:id/assign',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(assignCaseSchema),
    caseController.assignCase.bind(caseController)
);

router.post(
    '/:id/auto-assign',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(caseIdParamSchema),
    caseController.autoAssign.bind(caseController)
);

router.post(
    '/:id/reassign',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(reassignCaseSchema),
    caseController.reassignCase.bind(caseController)
);

router.post(
    '/:id/unassign',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(caseIdParamSchema),
    caseController.unassignCase.bind(caseController)
);

router.post(
    '/:id/start',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    caseController.startProgress.bind(caseController)
);

router.post(
    '/:id/await-customer',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(awaitingReasonSchema),
    caseController.setAwaitingCustomer.bind(caseController)
);

router.post(
    '/:id/await-internal',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(awaitingReasonSchema),
    caseController.setAwaitingInternal.bind(caseController)
);

router.post(
    '/:id/await-external',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(awaitingReasonSchema),
    caseController.setAwaitingExternal.bind(caseController)
);

router.post(
    '/:id/resolve',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(resolveCaseSchema),
    caseController.resolveCase.bind(caseController)
);

router.post(
    '/:id/approve',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(caseIdParamSchema),
    caseController.approveResolution.bind(caseController)
);

router.post(
    '/:id/reject',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(caseIdParamSchema),
    caseController.rejectResolution.bind(caseController)
);

router.post(
    '/:id/close',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(closeCaseSchema),
    caseController.closeCase.bind(caseController)
);

router.post(
    '/:id/reopen',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(reopenCaseSchema),
    caseController.reopenCase.bind(caseController)
);

router.post(
    '/:id/withdraw',
    requireAuth,
    validate(withdrawCaseSchema),
    caseController.withdrawCase.bind(caseController)
);

router.post(
    '/:id/escalate',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(escalateCaseSchema),
    caseController.escalateCase.bind(caseController)
);

router.post(
    '/:id/notes',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(addNoteSchema),
    caseController.addNote.bind(caseController)
);

router.get(
    '/:id/notes',
    requireAuth,
    validate(caseIdParamSchema),
    caseController.getNotes.bind(caseController)
);

router.get(
    '/:id/history',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    caseController.getHistory.bind(caseController)
);

router.get(
    '/:id/transitions',
    requireAuth,
    validate(caseIdParamSchema),
    caseController.getValidTransitions.bind(caseController)
);

// Optional auth: agents get req.user from cookie; customers/unauthenticated pass through
router.get(
    '/:id/messages',
    optionalAuth,
    validate(caseIdParamSchema),
    caseController.getMessages.bind(caseController)
);

router.post(
    '/:id/messages',
    optionalAuth,
    upload.single('file'),
    caseController.sendMessage.bind(caseController)
);

// Mark messages as read when agent views a case
router.post(
    '/:id/messages/read',
    requireAuth,
    validate(caseIdParamSchema),
    caseController.markMessagesAsRead.bind(caseController)
);

router.post(
    '/:id/attachments',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    upload.single('file'),
    attachmentController.uploadAttachment.bind(attachmentController)
);

router.get(
    '/:id/attachments',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    attachmentController.listAttachments.bind(attachmentController)
);

// ─── Investigation Notes ─────────────────────────────────────────────────────
// Structured investigation trail for audit, regulatory reporting, and case reopening

router.post(
    '/:id/investigation-notes',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(addInvestigationNoteSchema),
    caseController.addInvestigationNote.bind(caseController)
);

router.get(
    '/:id/investigation-notes',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    caseController.getInvestigationNotes.bind(caseController)
);

router.get(
    '/:id/investigation-notes/summary',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    caseController.getInvestigationNoteSummary.bind(caseController)
);

router.patch(
    '/:id/investigation-notes/:noteId',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(updateInvestigationNoteSchema),
    caseController.updateInvestigationNote.bind(caseController)
);

router.post(
    '/:id/investigation-notes/:noteId/approve',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(approveInvestigationNoteSchema),
    caseController.approveInvestigationNote.bind(caseController)
);

router.delete(
    '/:id/investigation-notes/:noteId',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(investigationNoteIdParamSchema),
    caseController.deleteInvestigationNote.bind(caseController)
);

// Resolution Suggestions (AI-Powered Resolution Assistant)
router.get(
    '/:id/resolution-suggestions',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO, UserRole.AGENT),
    validate(caseIdParamSchema),
    caseController.getResolutionSuggestions.bind(caseController)
);

// CSAT Feedback submission (public - customer submits after case closure)
router.post(
    '/:id/feedback',
    optionalAuth,
    validate(caseIdParamSchema),
    caseController.submitFeedback.bind(caseController)
);

export default router;

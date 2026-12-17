import { Router } from 'express';
import { customerChatController } from '../controllers/CustomerChatController';
import { validate } from '../middlewares/validate';
import {
    initSessionValidator,
    sendMessageValidator,
    getHistoryValidator,
    verifyOtpValidator,
    requestOtpValidator,
} from '../validators/customerChatValidators';

const router = Router();

/**
 * Customer-facing Chat API Routes
 *
 * These endpoints are for the web chat widget used by customers.
 * No authentication required - sessions are managed via sessionId.
 *
 * Base path: /api/v1/customer/chat
 */

/**
 * @route   POST /api/v1/customer/chat/init
 * @desc    Initialize a new chat session
 * @access  Public
 */
router.post('/init', validate(initSessionValidator), customerChatController.initSession);

/**
 * @route   POST /api/v1/customer/chat/message
 * @desc    Send a message from customer
 * @access  Public (requires valid sessionId)
 */
router.post('/message', validate(sendMessageValidator), customerChatController.sendMessage);

/**
 * @route   GET /api/v1/customer/chat/history
 * @desc    Get conversation history
 * @access  Public (requires valid sessionId)
 */
router.get('/history', validate(getHistoryValidator), customerChatController.getHistory);

/**
 * @route   POST /api/v1/customer/chat/validate-customer
 * @desc    Validate customer mobile with Synoriq - first step in auth flow
 * @access  Public (requires valid sessionId)
 */
router.post(
    '/validate-customer',
    validate(initSessionValidator),
    customerChatController.validateCustomer
);

/**
 * @route   POST /api/v1/customer/chat/request-otp
 * @desc    Request OTP for customer authentication
 *          - For loan customers: requires loanId validation
 *          - For non-loan customers: set skipLoanValidation=true
 * @access  Public (requires valid sessionId)
 */
router.post('/request-otp', validate(requestOtpValidator), customerChatController.requestOtp);

/**
 * @route   POST /api/v1/customer/chat/verify-otp
 * @desc    Verify OTP and authenticate customer
 * @access  Public (requires valid sessionId)
 */
router.post('/verify-otp', validate(verifyOtpValidator), customerChatController.verifyOtp);

/**
 * @route   POST /api/v1/customer/chat/end
 * @desc    End the chat session
 * @access  Public (requires valid sessionId)
 */
router.post('/end', validate(initSessionValidator), customerChatController.endSession);

/**
 * @route   GET /api/v1/customer/chat/status
 * @desc    Get session status (is agent handling, queue position, etc.)
 * @access  Public (requires valid sessionId)
 */
router.get('/status', validate(initSessionValidator), customerChatController.getStatus);

/**
 * @route   POST /api/v1/customer/chat/link-case
 * @desc    Link a case to a conversation (called by AI Engine after case creation)
 * @access  Internal (AI Engine)
 */
router.post('/link-case', customerChatController.linkCase);

export default router;

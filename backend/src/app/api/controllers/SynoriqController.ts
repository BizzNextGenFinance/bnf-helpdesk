/**
 * Synoriq Controller
 *
 * Exposes Synoriq LMS data to AI Engine for tool execution.
 * These endpoints are called by AI Engine's BackendClient.
 */

import { Request, Response, NextFunction } from 'express';
import { synoriqService } from '../../services/SynoriqService';
import { BadRequest } from '../../common/error';
import logger from '../../common/logger';

const successResponse = (res: Response, data: unknown) => {
    res.status(200).json({
        success: true,
        data,
        meta: {
            timestamp: new Date().toISOString(),
        },
    });
};

class SynoriqController {
    /**
     * GET /api/v1/synoriq/customers/:customerId/loans
     * Get all loans for a customer by their mobile number
     * Note: customerId in this context is actually the mobile number from AI Engine
     */
    async getCustomerLoans(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { customerId } = req.params;

            if (!customerId) {
                throw new BadRequest('Customer ID/Mobile is required');
            }

            logger.info({ customerId }, 'Fetching customer loans from Synoriq');

            const loans = await synoriqService.getLoansByMobile(customerId);

            // Map to expected format for AI Engine
            const mappedLoans = loans.map((loan) => ({
                loanId: loan.loanApplicationNumber,
                loanAccountNumber: loan.loanApplicationNumber,
                status: loan.status,
                mobileNumber: loan.mobileNumber,
            }));

            successResponse(res, {
                loans: mappedLoans,
                totalCount: mappedLoans.length,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/synoriq/customers/:customerId/loans/:loanId
     * Get detailed loan information
     */
    async getLoanDetails(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { loanId } = req.params;

            if (!loanId) {
                throw new BadRequest('Loan ID is required');
            }

            logger.info({ loanId }, 'Fetching loan details from Synoriq');

            const loanDetails = await synoriqService.getLoanDetails(loanId);

            successResponse(res, {
                loan: {
                    loanId: loanDetails.loanApplicationNumber,
                    loanAccountNumber: loanDetails.loanApplicationNumber,
                    customerId: loanDetails.customerId,
                    customerName: loanDetails.customerName,
                    mobile: loanDetails.mobile,
                    email: loanDetails.email,
                    productName: loanDetails.product,
                    scheme: loanDetails.scheme,
                    principalAmount: loanDetails.loanAmount,
                    disbursedAmount: loanDetails.disbursedAmount,
                    outstandingAmount: loanDetails.principalOutstanding,
                    interestRate: loanDetails.interestRate,
                    tenureMonths: loanDetails.tenureMonths,
                    emiAmount: loanDetails.emiAmount,
                    emisPaid: loanDetails.installmentsPaid,
                    emisRemaining: loanDetails.tenureMonths - loanDetails.installmentsPaid,
                    totalOverdue: loanDetails.totalOverdue,
                    dpd: loanDetails.dpd,
                    sanctionDate: loanDetails.sanctionDate,
                    status: loanDetails.dpd > 0 ? 'OVERDUE' : 'ACTIVE',
                    riskCategory: loanDetails.riskCategory,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/synoriq/customers/:customerId/loans/:loanId/emi-schedule
     * Get EMI schedule for a loan
     */
    async getEMISchedule(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { loanId } = req.params;

            if (!loanId) {
                throw new BadRequest('Loan ID is required');
            }

            logger.info({ loanId }, 'Fetching EMI schedule from Synoriq');

            const schedule = await synoriqService.getEMISchedule(loanId);

            // Map to expected format
            const mappedSchedule = schedule.schedule.map((item) => ({
                emiNumber: item.installmentNumber,
                dueDate: item.dueDate,
                emiAmount: item.amount,
                principal: item.principal,
                interest: item.interest,
                status:
                    item.status === 'Paid'
                        ? 'PAID'
                        : item.delayDays > 0
                          ? 'OVERDUE'
                          : item.status === 'Outstanding'
                            ? 'DUE'
                            : 'UPCOMING',
                pendingAmount: item.pendingAmount,
                delayDays: item.delayDays,
                isPEMI: item.isPEMI,
            }));

            successResponse(res, {
                loanId: schedule.loanApplicationNumber,
                totalEmis: schedule.totalInstallments,
                paidEmis: schedule.paidInstallments,
                pendingEmis: schedule.pendingInstallments,
                schedule: mappedSchedule,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/synoriq/customers/:customerId/loans/:loanId/overdue
     * Get overdue details for a loan
     */
    async getOverdueDetails(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { loanId } = req.params;

            if (!loanId) {
                throw new BadRequest('Loan ID is required');
            }

            logger.info({ loanId }, 'Fetching overdue details from Synoriq');

            const overdue = await synoriqService.getOverdueDetails(loanId);

            successResponse(res, {
                loanId: overdue.loanApplicationNumber,
                customerName: overdue.customerName,
                daysPastDue: overdue.daysPastDue,
                totalOverdue: overdue.totalOverdue,
                principalOverdue: overdue.principalOverdue,
                interestOverdue: overdue.interestOverdue,
                nextEmiDate: overdue.nextEmiDate,
                nextEmiAmount: overdue.nextEmiAmount,
                assetClassification: overdue.assetClassification,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/synoriq/customers/:customerId/payments
     * Get payment history for a customer
     */
    async getPaymentHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { customerId } = req.params;
            const { loanId, limit } = req.query;

            if (!customerId) {
                throw new BadRequest('Customer ID is required');
            }

            // If loanId provided, fetch receipts for that loan
            // Otherwise, we need to get all loans first and fetch receipts for each
            let receipts: Array<{
                paymentId: string;
                loanId: string;
                amount: number;
                paymentDate: string;
                paymentMode: string;
                status: string;
                referenceNumber?: string;
            }> = [];

            if (loanId) {
                logger.info({ loanId, limit }, 'Fetching payment receipts from Synoriq');
                const loanReceipts = await synoriqService.getPaymentReceipts(
                    loanId as string,
                    limit ? parseInt(limit as string, 10) : 10
                );
                receipts = loanReceipts.map((r) => ({
                    paymentId: r.receiptId,
                    loanId: loanId as string,
                    amount: r.amount,
                    paymentDate: r.paymentDate,
                    paymentMode: r.paymentMode,
                    status: r.status,
                    referenceNumber: r.referenceNumber,
                }));
            } else {
                // Get loans first, then receipts for each
                const loans = await synoriqService.getLoansByMobile(customerId);
                for (const loan of loans.slice(0, 3)) {
                    // Limit to first 3 loans
                    const loanReceipts = await synoriqService.getPaymentReceipts(
                        loan.loanApplicationNumber,
                        5
                    );
                    receipts.push(
                        ...loanReceipts.map((r) => ({
                            paymentId: r.receiptId,
                            loanId: loan.loanApplicationNumber,
                            amount: r.amount,
                            paymentDate: r.paymentDate,
                            paymentMode: r.paymentMode,
                            status: r.status,
                            referenceNumber: r.referenceNumber,
                        }))
                    );
                }
            }

            // Sort by date descending and limit
            receipts.sort(
                (a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime()
            );

            const maxLimit = limit ? parseInt(limit as string, 10) : 10;
            receipts = receipts.slice(0, maxLimit);

            const totalPaid = receipts
                .filter((r) => r.status === 'SUCCESS')
                .reduce((sum, r) => sum + r.amount, 0);

            successResponse(res, {
                payments: receipts,
                totalPaidAmount: totalPaid,
                count: receipts.length,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/synoriq/health
     * Health check for Synoriq integration
     */
    async healthCheck(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const health = await synoriqService.healthCheck();
            successResponse(res, health);
        } catch (error) {
            next(error);
        }
    }
}

export const synoriqController = new SynoriqController();

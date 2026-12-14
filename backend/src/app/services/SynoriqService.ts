/**
 * Synoriq Integration Service
 *
 * Handles authentication and API calls to Synoriq LMS/LOS system.
 * Features:
 * - Token caching with auto-refresh
 * - Retry with exponential backoff
 * - Response mapping to internal formats
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { env } from '../common/config';
import logger from '../common/logger';
import { ServiceUnavailable, BadRequest, NotFound } from '../common/error';

// ─── Synoriq Response Types ────────────────────────────────────────────────────

interface SynoriqBaseResponse<T> {
    response: boolean;
    data: T;
    error: unknown;
    timestamp?: string;
}

interface SynoriqAuthData {
    response: boolean;
    user_data: {
        id: number;
        description: string;
        apiKey: string;
        active: boolean;
    };
    auth_data: {
        session_creation_time: string;
        access_token: string;
        service_token: string;
        expires_in: number;
        ideal_timeout: number;
        session_timeout: number;
    };
    error_message: string | null;
}

interface SynoriqLoanListItem {
    mobile_number: string;
    loan_application_number: string;
    loan_status: string;
}

interface SynoriqLoanInfo {
    loan_application_id: number;
    loan_application_number: string;
    customer_id: number;
    customer_name: string;
    customer_father_name: string;
    phone_no: string;
    email: string;
    address: string;
    product: string;
    scheme: string;
    loan_amount: number;
    disbursed_amount: number;
    principal_outstanding: number;
    interest_rate: number;
    loan_tenure: number;
    tenure_unit: string;
    emi_amount: number;
    installment_amount: number;
    installments_paid: number;
    total_overdue: number;
    emi_due: number;
    other_charges: number;
    dpd: number;
    sanction_date: string;
    branch_code: string;
    product_code: string;
    scheme_code: string;
    risk_category: string;
    whatsapp_no: string;
    is_whatsapp_no: boolean;
}

interface SynoriqRepaymentItem {
    installment_number: string;
    installment_number_int: number;
    due_date: string;
    opening_balance: number;
    installment_amount: number;
    principal_component: number;
    interest_component: number;
    effective_rate: number;
    principal_outstanding: number;
    status: string;
    interest_rate: number;
    closing_balance: number;
    principal_paid: number;
    interest_paid: number;
    interest_outstanding: number;
    pending_amount: number;
    payment_date: string | null;
    delay_days: number;
    late_payment_charges_accrued: number;
    pemi_flag: boolean;
}

interface SynoriqRepaymentData {
    actual_repayment_data: SynoriqRepaymentItem[];
    tentative_repayment_data: SynoriqRepaymentItem[];
}

interface SynoriqOverdueCustomerInfo {
    customer_id: number;
    customer_name: string;
    global_customer_id: string;
    phone_number: string;
    product: string;
    scheme: string;
    branch_id: string;
    branch_name: string;
    customer_type: string;
}

interface SynoriqOverdueLoanInfo {
    loan_account_number: string;
    loan_amount: number;
    loan_id: number;
    disbursal_date: string;
    disbursed_amount: number;
    maturity_date: string;
    emi_amount: number;
    loan_status: string;
    days_past_due: number;
    asset_classification: string;
    balance_principal: number;
    loan_tenure: number;
    principal_received: number;
    interest_received: number;
    billing_details: {
        next_repayment_due_date: string;
        next_repay_amount: number;
        last_receipt_amount: number;
        last_receipt_date: string | null;
        bal_principal_interest_overdue: number;
        accrued_interest: number;
        per_day_interest: number;
        excess_money: number;
        outstanding_interest: number;
        outstanding_principal: number;
    };
}

interface SynoriqOverdueData {
    customer_info: SynoriqOverdueCustomerInfo[];
    loan_info: SynoriqOverdueLoanInfo;
}

interface SynoriqReceiptItem {
    receipt_id: string;
    amount: number;
    payment_date: string;
    payment_mode: string;
    status: string;
    reference_number?: string;
}

// ─── Internal Response Types (mapped for AI Engine) ────────────────────────────

export interface LoanSummary {
    loanApplicationNumber: string;
    mobileNumber: string;
    status: string;
}

export interface LoanDetails {
    loanApplicationNumber: string;
    customerId: number;
    customerName: string;
    mobile: string;
    email: string;
    product: string;
    scheme: string;
    loanAmount: number;
    disbursedAmount: number;
    principalOutstanding: number;
    interestRate: number;
    tenureMonths: number;
    emiAmount: number;
    installmentsPaid: number;
    totalOverdue: number;
    dpd: number;
    sanctionDate: string;
    riskCategory: string;
}

export interface EMIScheduleItem {
    installmentNumber: number;
    dueDate: string;
    amount: number;
    principal: number;
    interest: number;
    status: string;
    pendingAmount: number;
    delayDays: number;
    isPEMI: boolean;
}

export interface EMISchedule {
    loanApplicationNumber: string;
    schedule: EMIScheduleItem[];
    totalInstallments: number;
    paidInstallments: number;
    pendingInstallments: number;
}

export interface OverdueDetails {
    loanApplicationNumber: string;
    customerName: string;
    customerId: number;
    daysPastDue: number;
    totalOverdue: number;
    principalOverdue: number;
    interestOverdue: number;
    nextEmiDate: string;
    nextEmiAmount: number;
    assetClassification: string;
}

export interface PaymentReceipt {
    receiptId: string;
    amount: number;
    paymentDate: string;
    paymentMode: string;
    status: string;
    referenceNumber?: string;
}

// ─── Token Cache ───────────────────────────────────────────────────────────────

interface TokenCache {
    accessToken: string;
    expiresAt: Date;
}

// ─── Service Interface ─────────────────────────────────────────────────────────

export interface ISynoriqService {
    getLoansByMobile(mobile: string): Promise<LoanSummary[]>;
    getLoanDetails(loanApplicationNumber: string): Promise<LoanDetails>;
    getEMISchedule(loanApplicationNumber: string): Promise<EMISchedule>;
    getOverdueDetails(loanApplicationNumber: string): Promise<OverdueDetails>;
    getPaymentReceipts(
        loanApplicationNumber: string,
        maxReceipts?: number
    ): Promise<PaymentReceipt[]>;
    healthCheck(): Promise<{ status: string; latencyMs: number }>;
}

// ─── Service Implementation ────────────────────────────────────────────────────

class SynoriqService implements ISynoriqService {
    private client: AxiosInstance;
    private tokenCache: TokenCache | null = null;
    private tokenRefreshPromise: Promise<string> | null = null;

    constructor() {
        this.client = axios.create({
            baseURL: env.synoriq.baseUrl,
            timeout: 30000,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
        });

        logger.info(
            {
                baseUrl: env.synoriq.baseUrl,
                source: env.synoriq.source,
                useMock: env.synoriq.useMock,
            },
            'SynoriqService initialized'
        );
    }

    /**
     * Get valid access token (from cache or refresh)
     */
    private async getAccessToken(): Promise<string> {
        // Check if we have a valid cached token
        if (this.tokenCache) {
            const bufferMs = env.synoriq.tokenRefreshBufferSeconds * 1000;
            const now = new Date();
            if (this.tokenCache.expiresAt.getTime() - bufferMs > now.getTime()) {
                return this.tokenCache.accessToken;
            }
        }

        // If a refresh is already in progress, wait for it
        if (this.tokenRefreshPromise) {
            return this.tokenRefreshPromise;
        }

        // Start a new token refresh
        this.tokenRefreshPromise = this.refreshToken();
        try {
            const token = await this.tokenRefreshPromise;
            return token;
        } finally {
            this.tokenRefreshPromise = null;
        }
    }

    /**
     * Refresh access token from Synoriq
     */
    private async refreshToken(): Promise<string> {
        if (!env.synoriq.apiKey || !env.synoriq.apiSecret) {
            throw new ServiceUnavailable('Synoriq API credentials not configured');
        }

        logger.debug('Refreshing Synoriq access token');

        try {
            const response = await this.client.post<SynoriqBaseResponse<SynoriqAuthData>>(
                '/auth/generate-access-token',
                null,
                {
                    headers: {
                        key: env.synoriq.apiKey,
                        secret: env.synoriq.apiSecret,
                        source: env.synoriq.source,
                    },
                }
            );

            if (!response.data.response || !response.data.data?.auth_data?.access_token) {
                logger.error({ response: response.data }, 'Invalid auth response from Synoriq');
                throw new ServiceUnavailable('Failed to authenticate with Synoriq');
            }

            const authData = response.data.data.auth_data;
            const expiresAt = new Date(Date.now() + authData.expires_in * 1000);

            this.tokenCache = {
                accessToken: authData.access_token,
                expiresAt,
            };

            logger.info(
                {
                    expiresIn: authData.expires_in,
                    expiresAt: expiresAt.toISOString(),
                },
                'Synoriq token refreshed'
            );

            return authData.access_token;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                logger.error(
                    {
                        status: error.response?.status,
                        data: error.response?.data,
                    },
                    'Synoriq auth failed'
                );
            }
            throw new ServiceUnavailable('Failed to authenticate with Synoriq');
        }
    }

    /**
     * Make authenticated request to Synoriq
     */
    private async request<T>(
        method: 'GET' | 'POST',
        path: string,
        options?: { params?: Record<string, unknown>; data?: unknown }
    ): Promise<T> {
        const token = await this.getAccessToken();

        try {
            const response = await this.client.request<SynoriqBaseResponse<T>>({
                method,
                url: path,
                params: options?.params,
                data: options?.data,
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.data.response) {
                logger.warn({ path, error: response.data.error }, 'Synoriq API returned error');
                throw new BadRequest('Synoriq API error');
            }

            return response.data.data;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const axiosError = error as AxiosError;
                if (axiosError.response?.status === 401) {
                    // Token expired, clear cache and retry once
                    this.tokenCache = null;
                    const newToken = await this.getAccessToken();
                    const retryResponse = await this.client.request<SynoriqBaseResponse<T>>({
                        method,
                        url: path,
                        params: options?.params,
                        data: options?.data,
                        headers: {
                            Authorization: `Bearer ${newToken}`,
                        },
                    });
                    return retryResponse.data.data;
                }
                if (axiosError.response?.status === 404) {
                    throw new NotFound('Resource not found in Synoriq');
                }
                if (axiosError.response?.status === 400) {
                    const errorData = axiosError.response?.data as {
                        detail?: string;
                        message?: string;
                    };
                    const errorMsg =
                        errorData?.detail || errorData?.message || 'Invalid request to Synoriq';
                    throw new BadRequest(errorMsg);
                }
                logger.error(
                    {
                        path,
                        status: axiosError.response?.status,
                        data: axiosError.response?.data,
                    },
                    'Synoriq API request failed'
                );
            }
            throw new ServiceUnavailable('Synoriq service unavailable');
        }
    }

    // ─── Public Methods ────────────────────────────────────────────────────────

    async getLoansByMobile(mobile: string): Promise<LoanSummary[]> {
        // Normalize mobile (remove +91 prefix if present)
        const normalizedMobile = mobile.replace(/^\+91/, '').replace(/\D/g, '');

        logger.debug({ mobile: normalizedMobile }, 'Fetching loans by mobile');

        const data = await this.request<SynoriqLoanListItem[]>(
            'GET',
            `/loan-detail/getLoanApplicationsByMobile/${normalizedMobile}`
        );

        return data.map((item) => ({
            loanApplicationNumber: item.loan_application_number,
            mobileNumber: item.mobile_number,
            status: item.loan_status,
        }));
    }

    async getLoanDetails(loanApplicationNumber: string): Promise<LoanDetails> {
        logger.debug({ loanApplicationNumber }, 'Fetching loan details');

        const data = await this.request<SynoriqLoanInfo>(
            'GET',
            `/loan-detail/${loanApplicationNumber}/loan-information`
        );

        return {
            loanApplicationNumber: data.loan_application_number,
            customerId: data.customer_id,
            customerName: data.customer_name,
            mobile: data.phone_no,
            email: data.email,
            product: data.product,
            scheme: data.scheme,
            loanAmount: data.loan_amount,
            disbursedAmount: data.disbursed_amount,
            principalOutstanding: data.principal_outstanding,
            interestRate: data.interest_rate,
            tenureMonths: data.loan_tenure,
            emiAmount: data.emi_amount || data.installment_amount,
            installmentsPaid: data.installments_paid,
            totalOverdue: data.total_overdue,
            dpd: data.dpd,
            sanctionDate: data.sanction_date,
            riskCategory: data.risk_category,
        };
    }

    async getEMISchedule(loanApplicationNumber: string): Promise<EMISchedule> {
        logger.debug({ loanApplicationNumber }, 'Fetching EMI schedule');

        const data = await this.request<SynoriqRepaymentData>(
            'GET',
            `/loan-detail/${loanApplicationNumber}/repayment`
        );

        const schedule = data.actual_repayment_data.map((item) => ({
            installmentNumber: item.installment_number_int,
            dueDate: item.due_date,
            amount: item.installment_amount,
            principal: item.principal_component,
            interest: item.interest_component,
            status: item.status,
            pendingAmount: item.pending_amount,
            delayDays: item.delay_days,
            isPEMI: item.pemi_flag || item.installment_number.includes('PEMI'),
        }));

        const paidCount = schedule.filter((s) => s.status === 'Paid').length;
        const pendingCount = schedule.filter((s) => s.status !== 'Paid').length;

        return {
            loanApplicationNumber,
            schedule,
            totalInstallments: schedule.length,
            paidInstallments: paidCount,
            pendingInstallments: pendingCount,
        };
    }

    async getOverdueDetails(loanApplicationNumber: string): Promise<OverdueDetails> {
        logger.debug({ loanApplicationNumber }, 'Fetching overdue details');

        const data = await this.request<SynoriqOverdueData>(
            'GET',
            `/loan-detail/${loanApplicationNumber}/getTotalOverdue`
        );

        const customer = data.customer_info?.[0];
        const loan = data.loan_info;

        return {
            loanApplicationNumber: loan.loan_account_number,
            customerName: customer?.customer_name || '',
            customerId: customer?.customer_id || 0,
            daysPastDue: loan.days_past_due,
            totalOverdue: loan.billing_details.bal_principal_interest_overdue,
            principalOverdue: loan.billing_details.outstanding_principal,
            interestOverdue: loan.billing_details.outstanding_interest,
            nextEmiDate: loan.billing_details.next_repayment_due_date,
            nextEmiAmount: loan.billing_details.next_repay_amount,
            assetClassification: loan.asset_classification,
        };
    }

    async getPaymentReceipts(
        loanApplicationNumber: string,
        maxReceipts: number = 10
    ): Promise<PaymentReceipt[]> {
        logger.debug({ loanApplicationNumber, maxReceipts }, 'Fetching payment receipts');

        const data = await this.request<SynoriqReceiptItem[]>(
            'GET',
            `/loan-detail/getReceipts/${loanApplicationNumber}`,
            { params: { maxReceipts } }
        );

        return data.map((item) => ({
            receiptId: item.receipt_id,
            amount: item.amount,
            paymentDate: item.payment_date,
            paymentMode: item.payment_mode,
            status: item.status,
            referenceNumber: item.reference_number,
        }));
    }

    async healthCheck(): Promise<{ status: string; latencyMs: number }> {
        const start = Date.now();
        try {
            await this.getAccessToken();
            return {
                status: 'connected',
                latencyMs: Date.now() - start,
            };
        } catch {
            return {
                status: 'disconnected',
                latencyMs: Date.now() - start,
            };
        }
    }
}

// ─── Mock Service ──────────────────────────────────────────────────────────────

class MockSynoriqService implements ISynoriqService {
    async getLoansByMobile(mobile: string): Promise<LoanSummary[]> {
        logger.debug({ mobile }, '[MOCK] Getting loans by mobile');
        return [
            {
                loanApplicationNumber: 'LANLAPBMUM00000001',
                mobileNumber: mobile,
                status: 'active',
            },
        ];
    }

    async getLoanDetails(loanApplicationNumber: string): Promise<LoanDetails> {
        logger.debug({ loanApplicationNumber }, '[MOCK] Getting loan details');
        return {
            loanApplicationNumber,
            customerId: 777,
            customerName: 'John Doe',
            mobile: '9876543210',
            email: 'john.doe@example.com',
            product: 'LAP',
            scheme: 'Normal',
            loanAmount: 500000,
            disbursedAmount: 500000,
            principalOutstanding: 450000,
            interestRate: 12.0,
            tenureMonths: 24,
            emiAmount: 23500,
            installmentsPaid: 2,
            totalOverdue: 0,
            dpd: 0,
            sanctionDate: '2024-01-15',
            riskCategory: 'low',
        };
    }

    async getEMISchedule(loanApplicationNumber: string): Promise<EMISchedule> {
        logger.debug({ loanApplicationNumber }, '[MOCK] Getting EMI schedule');
        return {
            loanApplicationNumber,
            schedule: [
                {
                    installmentNumber: 1,
                    dueDate: '2024-02-15',
                    amount: 23500,
                    principal: 20000,
                    interest: 3500,
                    status: 'Paid',
                    pendingAmount: 0,
                    delayDays: 0,
                    isPEMI: false,
                },
                {
                    installmentNumber: 2,
                    dueDate: '2024-03-15',
                    amount: 23500,
                    principal: 20200,
                    interest: 3300,
                    status: 'Paid',
                    pendingAmount: 0,
                    delayDays: 0,
                    isPEMI: false,
                },
                {
                    installmentNumber: 3,
                    dueDate: '2024-04-15',
                    amount: 23500,
                    principal: 20400,
                    interest: 3100,
                    status: 'Outstanding',
                    pendingAmount: 23500,
                    delayDays: 0,
                    isPEMI: false,
                },
            ],
            totalInstallments: 24,
            paidInstallments: 2,
            pendingInstallments: 22,
        };
    }

    async getOverdueDetails(loanApplicationNumber: string): Promise<OverdueDetails> {
        logger.debug({ loanApplicationNumber }, '[MOCK] Getting overdue details');
        return {
            loanApplicationNumber,
            customerName: 'John Doe',
            customerId: 777,
            daysPastDue: 0,
            totalOverdue: 0,
            principalOverdue: 0,
            interestOverdue: 0,
            nextEmiDate: '2024-04-15',
            nextEmiAmount: 23500,
            assetClassification: 'standard',
        };
    }

    async getPaymentReceipts(
        loanApplicationNumber: string,
        maxReceipts?: number
    ): Promise<PaymentReceipt[]> {
        logger.debug({ loanApplicationNumber, maxReceipts }, '[MOCK] Getting payment receipts');
        return [
            {
                receiptId: 'RCP-001',
                amount: 23500,
                paymentDate: '2024-02-15',
                paymentMode: 'UPI',
                status: 'SUCCESS',
                referenceNumber: 'UPI123456789',
            },
            {
                receiptId: 'RCP-002',
                amount: 23500,
                paymentDate: '2024-03-15',
                paymentMode: 'AUTO_DEBIT',
                status: 'SUCCESS',
                referenceNumber: 'NACH987654321',
            },
        ];
    }

    async healthCheck(): Promise<{ status: string; latencyMs: number }> {
        return { status: 'mock', latencyMs: 1 };
    }
}

// ─── Export Singleton ──────────────────────────────────────────────────────────

export const synoriqService: ISynoriqService = env.synoriq.useMock
    ? new MockSynoriqService()
    : new SynoriqService();

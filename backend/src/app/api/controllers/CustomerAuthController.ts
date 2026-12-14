import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { otpService } from '../../services/OtpService';
import { customerRepository } from '../../repositories/CustomerRepository';
import { env } from '../../common/config';

class CustomerAuthController {
    async requestOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { mobile, name } = req.body;

            if (!mobile || !name) {
                res.status(400).json({
                    success: false,
                    error: { code: 'AE-CUST001', message: 'Mobile and name are required' },
                });
                return;
            }

            if (!/^[6-9]\d{9}$/.test(mobile)) {
                res.status(400).json({
                    success: false,
                    error: { code: 'AE-CUST002', message: 'Invalid mobile number' },
                });
                return;
            }

            const ip =
                (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
                req.ip ||
                '0.0.0.0';
            const rateLimit = await otpService.checkRateLimit(mobile, ip);

            if (!rateLimit.allowed) {
                res.status(429).json({
                    success: false,
                    error: { code: 'AE-CUST005', message: rateLimit.reason },
                });
                return;
            }

            const result = await otpService.requestOtp(mobile, name);

            if (!result.success) {
                res.status(500).json({
                    success: false,
                    error: { code: 'AE-CUST006', message: result.error || 'Failed to send OTP' },
                });
                return;
            }

            res.status(200).json({
                success: true,
                data: { message: 'OTP sent successfully' },
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }

    async verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { mobile, otp, name } = req.body;

            if (!mobile || !otp) {
                res.status(400).json({
                    success: false,
                    error: { code: 'AE-CUST003', message: 'Mobile and OTP are required' },
                });
                return;
            }

            const result = await otpService.verifyOtp(mobile, otp);

            if (!result.valid) {
                res.status(401).json({
                    success: false,
                    error: { code: 'AE-CUST004', message: result.reason || 'Invalid OTP' },
                });
                return;
            }

            // Find or create a persistent customer record
            const customerName = result.name || name || 'Customer';
            const customer = await customerRepository.findOrCreate(mobile, customerName);

            // Update name if it changed
            if (customer.name !== customerName) {
                await customerRepository.updateName(customer.id, customerName);
                customer.name = customerName;
            }

            const customerToken = jwt.sign(
                {
                    sub: customer.id,
                    customerId: customer.id,
                    mobile,
                    name: customer.name,
                    role: 'CUSTOMER',
                },
                env.jwt.accessSecret,
                { expiresIn: '2h', issuer: 'bnf-helpdesk' }
            );

            res.status(200).json({
                success: true,
                data: {
                    token: customerToken,
                    customer: {
                        id: customer.id,
                        name: customer.name,
                        mobile,
                    },
                },
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const customerAuthController = new CustomerAuthController();

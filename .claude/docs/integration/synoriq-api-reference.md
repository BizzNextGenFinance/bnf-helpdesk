# Synoriq API Reference for BNF Helpdesk

## Overview

This document contains the Synoriq APIs relevant for BNF Helpdesk integration.

**Base URL (Pre-prod):** `https://api-preprod.synofin.tech/api-box`  
**Authentication:** OAuth2.0 Bearer Tokens

---

## 1. Authentication

### Generate Access Token
```
POST /auth/generate-access-token

Headers:
  key: {BNF_API_KEY}
  secret: {BNF_API_SECRET}
  source: "bnf"

Response:
{
  "data": {
    "auth_data": {
      "access_token": "...",
      "expires_in": 3600
    }
  }
}
```

**Note:** Token expires in 1 hour. Implement token caching with refresh 60s before expiry.

---

## 2. OTP APIs (Customer Authentication)

### Send OTP
```
POST /user/send-otp

Headers:
  Authorization: Bearer {access_token}
  Content-Type: application/json

Body:
{
  "mobile": "9876543210"
}
```

### Verify OTP
```
POST /user/verify-otp

Headers:
  Authorization: Bearer {access_token}
  Content-Type: application/json

Body:
{
  "mobile": "9876543210",
  "otp": "123456"
}
```

---

## 3. Customer APIs

### Get Customer by Customer ID
```
GET /lms/customer/cid/:customerId

Headers:
  Authorization: Bearer {access_token}

Response:
{
  "data": {
    "customer_id": "...",
    "name": "...",
    "mobile": "...",
    "email": "...",
    ...
  }
}
```

### Get Customer by Global ID
```
GET /lms/customer/gid/:globalCustomerId

Headers:
  Authorization: Bearer {access_token}
```

---

## 4. Loan Lookup APIs

### Get Loans by Mobile Number (KEY API)
```
GET /loan-detail/getLoanApplicationsByMobile/:mobile

Headers:
  Authorization: Bearer {access_token}

Response:
{
  "data": [
    {
      "loanApplicationNumber": "LN-2024-001234",
      "product": "MSME Loan",
      "status": "ACTIVE",
      "sanctionedAmount": 500000,
      "disbursedAmount": 500000,
      ...
    }
  ]
}
```

### Get All Loans by Loan ID
```
GET /loan-detail/fetchAllLoans?loanId={loanId}

Headers:
  Authorization: Bearer {access_token}
```

---

## 5. Loan Detail APIs

### Get Loan Information
```
GET /loan-detail/:loanApplicationNumber/loan-information

Headers:
  Authorization: Bearer {access_token}

Response:
{
  "data": {
    "loanApplicationNumber": "...",
    "sanctionedAmount": 500000,
    "disbursedAmount": 500000,
    "principalOutstanding": 450000,
    "interestRate": 18.5,
    "tenure": 36,
    "emiAmount": 18500,
    "nextEmiDate": "2024-02-05",
    "status": "ACTIVE",
    ...
  }
}
```

### Get Repayment Schedule (EMI Details)
```
GET /loan-detail/:loanApplicationNumber/repayment

Headers:
  Authorization: Bearer {access_token}

Response:
{
  "data": {
    "schedule": [
      {
        "installmentNo": 1,
        "dueDate": "2024-01-05",
        "emiAmount": 18500,
        "principalComponent": 12000,
        "interestComponent": 6500,
        "status": "PAID"
      },
      {
        "installmentNo": 2,
        "dueDate": "2024-02-05",
        "emiAmount": 18500,
        "principalComponent": 12200,
        "interestComponent": 6300,
        "status": "PENDING"
      },
      ...
    ]
  }
}
```

### Get Financial Details
```
GET /loan-detail/:loanApplicationNumber/financial-details

Headers:
  Authorization: Bearer {access_token}
```

### Get Total Overdue Amount
```
GET /loan-detail/:loanApplicationNumber/getTotalOverdue

Headers:
  Authorization: Bearer {access_token}

Response:
{
  "data": {
    "totalOverdue": 37000,
    "principalOverdue": 24000,
    "interestOverdue": 13000,
    "penaltyCharges": 500,
    "daysOverdue": 45
  }
}
```

### Get Charges
```
GET /loan-detail/:loanApplicationNumber/charges

Headers:
  Authorization: Bearer {access_token}
```

### Get Disbursement Information
```
GET /loan-detail/:loanApplicationNumber/disbursement-information

Headers:
  Authorization: Bearer {access_token}
```

---

## 6. Payment/Receipt APIs

### Get Payment Receipts
```
GET /loan-detail/getReceipts/:loanApplicationNumber?maxReceipts=10

Headers:
  Authorization: Bearer {access_token}

Response:
{
  "data": [
    {
      "receiptId": "RCP-001234",
      "amount": 18500,
      "paymentDate": "2024-01-05",
      "paymentMode": "UPI",
      "status": "SUCCESS"
    },
    ...
  ]
}
```

### Get DPD (Days Past Due) History
```
GET /loan-detail/:loanApplicationNumber/dpd-day-wise-history?start_date=2024-01-01&end_date=2024-12-31

Headers:
  Authorization: Bearer {access_token}
```

---

## 7. Document APIs

### Upload Document to Loan
```
POST /lms/loan/add-document/:loanApplicationNumber

Headers:
  Authorization: Bearer {access_token}
  Content-Type: multipart/form-data

Body (multipart):
  - file: (binary)
  - documentKey: "IDENTITY_PROOF"
  - documentType: "application"
  - remarks: "Uploaded via helpdesk"
```

---

## Usage in BNF Helpdesk

### AI Engine Tool Calls

| Tool Name | Synoriq API | Use Case |
|-----------|-------------|----------|
| `get_customer_loans` | `/loan-detail/getLoanApplicationsByMobile/:mobile` | Customer asks about their loans |
| `get_loan_details` | `/loan-detail/:loanApplicationNumber/loan-information` | Loan status inquiry |
| `get_emi_schedule` | `/loan-detail/:loanApplicationNumber/repayment` | EMI due date questions |
| `get_overdue_amount` | `/loan-detail/:loanApplicationNumber/getTotalOverdue` | Outstanding balance |
| `get_payment_history` | `/loan-detail/getReceipts/:loanApplicationNumber` | Payment receipts |

### Backend API (Auth Module)

| Feature | Synoriq API | Use Case |
|---------|-------------|----------|
| Customer OTP Login | `/user/send-otp`, `/user/verify-otp` | Authenticate customers |
| Verify Customer | `/loan-detail/getLoanApplicationsByMobile/:mobile` | Confirm customer exists |

---

## Environment Variables

```env
# Synoriq API Configuration
SYNORIQ_BASE_URL=https://api-preprod.synofin.tech/api-box
SYNORIQ_API_KEY=your-api-key
SYNORIQ_API_SECRET=your-api-secret
SYNORIQ_SOURCE=bnf
```

---

## Error Handling

| HTTP Status | Meaning |
|-------------|---------|
| 200 | Success |
| 400 | Bad Request - Invalid parameters |
| 401 | Unauthorized - Token expired or invalid |
| 404 | Not Found - Resource doesn't exist |
| 500 | Server Error |

---

## Rate Limits

Contact Synoriq support for rate limit details. Implement exponential backoff for 429 responses.

---

## Source

Extracted from: `_local/Synoriq's API Documentation.postman_collection.json`

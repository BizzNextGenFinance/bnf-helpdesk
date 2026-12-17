"""
Backend API Client

HTTP client for AI Engine to call Backend APIs for tool execution.
Handles OTP, case creation, loan lookups, etc.
"""

import asyncio
from typing import Optional, Dict, Any
from dataclasses import dataclass

import httpx

from app.core import settings, logger
from app.core.exceptions import AIEngineError


class BackendAPIError(AIEngineError):
    """Error from Backend API call"""

    def __init__(
        self,
        message: str,
        status_code: Optional[int] = None,
        backend_code: Optional[str] = None
    ):
        details = {}
        if status_code:
            details["status_code"] = status_code
        if backend_code:
            details["backend_code"] = backend_code
        super().__init__(message, "AI_500", details)
        self.status_code = status_code
        self.backend_code = backend_code


@dataclass
class BackendResponse:
    """Standardized response from Backend API"""
    success: bool
    data: Dict[str, Any]
    error: Optional[str] = None
    error_code: Optional[str] = None


class BackendClient:
    """
    HTTP client for calling Backend APIs.

    Used by ToolExecutor to execute tools like:
    - OTP send/verify
    - Case creation
    - Customer/loan lookups
    """

    def __init__(
        self,
        base_url: Optional[str] = None,
        timeout: int = 30,
        api_key: Optional[str] = None
    ):
        self._base_url = (base_url or settings.BACKEND_API_URL).rstrip("/")
        self._timeout = timeout
        self._api_key = api_key or settings.BACKEND_API_KEY
        self._client: Optional[httpx.AsyncClient] = None

    async def _get_client(self) -> httpx.AsyncClient:
        """Get or create HTTP client"""
        if self._client is None or self._client.is_closed:
            headers = {"Content-Type": "application/json"}
            if self._api_key:
                headers["X-API-Key"] = self._api_key
            self._client = httpx.AsyncClient(
                base_url=self._base_url,
                timeout=self._timeout,
                headers=headers
            )
        return self._client

    async def close(self):
        """Close HTTP client"""
        if self._client and not self._client.is_closed:
            await self._client.aclose()
            self._client = None

    def _parse_response(self, response: httpx.Response) -> BackendResponse:
        """Parse Backend API response"""
        try:
            data = response.json()
        except Exception:
            data = {"raw": response.text}

        if response.is_success:
            return BackendResponse(
                success=data.get("success", True),
                data=data.get("data", data)
            )
        else:
            error_info = data.get("error", {})
            # Handle case where error is a string instead of dict
            if isinstance(error_info, str):
                error_message = error_info
                error_code = None
            elif isinstance(error_info, dict):
                error_message = error_info.get("message", response.text)
                error_code = error_info.get("code")
            else:
                error_message = data.get("message", response.text)
                error_code = data.get("code")
            return BackendResponse(
                success=False,
                data={},
                error=error_message,
                error_code=error_code
            )

    async def get(
        self,
        path: str,
        params: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None
    ) -> BackendResponse:
        """Make GET request to Backend"""
        client = await self._get_client()
        try:
            response = await client.get(path, params=params, headers=headers)
            return self._parse_response(response)
        except httpx.TimeoutException:
            logger.error(f"Backend request timeout: GET {path}")
            raise BackendAPIError("Backend request timed out", status_code=504)
        except httpx.RequestError as e:
            logger.error(f"Backend request failed: GET {path} - {e}")
            raise BackendAPIError(f"Backend connection error: {str(e)}")

    async def post(
        self,
        path: str,
        json: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None
    ) -> BackendResponse:
        """Make POST request to Backend"""
        client = await self._get_client()
        try:
            response = await client.post(path, json=json, headers=headers)
            return self._parse_response(response)
        except httpx.TimeoutException:
            logger.error(f"Backend request timeout: POST {path}")
            raise BackendAPIError("Backend request timed out", status_code=504)
        except httpx.RequestError as e:
            logger.error(f"Backend request failed: POST {path} - {e}")
            raise BackendAPIError(f"Backend connection error: {str(e)}")

    async def patch(
        self,
        path: str,
        json: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None
    ) -> BackendResponse:
        """Make PATCH request to Backend"""
        client = await self._get_client()
        try:
            response = await client.patch(path, json=json, headers=headers)
            return self._parse_response(response)
        except httpx.TimeoutException:
            logger.error(f"Backend request timeout: PATCH {path}")
            raise BackendAPIError("Backend request timed out", status_code=504)
        except httpx.RequestError as e:
            logger.error(f"Backend request failed: PATCH {path} - {e}")
            raise BackendAPIError(f"Backend connection error: {str(e)}")

    # ─── Specific API Methods ─────────────────────────────────────────────────

    async def validate_customer(
        self,
        session_id: str,
        mobile: str,
        name: Optional[str] = None
    ) -> BackendResponse:
        """Validate customer mobile with Synoriq - first step of auth"""
        return await self.post(
            "/api/v1/customer/chat/validate-customer",
            json={
                "sessionId": session_id,
                "customerMobile": mobile,
                "customerName": name or "Customer"
            }
        )

    async def request_otp(
        self,
        session_id: str,
        mobile: str,
        name: Optional[str] = None,
        loan_id: Optional[str] = None,
        skip_loan_validation: bool = False
    ) -> BackendResponse:
        """Request OTP for customer verification. For non-loan customers, set skip_loan_validation=True."""
        payload = {
            "sessionId": session_id,
            "customerMobile": mobile,
            "customerName": name or "Customer"
        }
        if loan_id:
            payload["loanId"] = loan_id
        if skip_loan_validation:
            payload["skipLoanValidation"] = True
        return await self.post("/api/v1/customer/chat/request-otp", json=payload)

    async def verify_otp(
        self,
        session_id: str,
        otp: str
    ) -> BackendResponse:
        """Verify OTP and authenticate customer"""
        return await self.post(
            "/api/v1/customer/chat/verify-otp",
            json={
                "sessionId": session_id,
                "otp": otp
            }
        )

    async def get_category_by_code(self, code: str) -> BackendResponse:
        """Get category by code for case creation"""
        return await self.get(f"/api/v1/categories/by-code/{code}")

    async def create_case(
        self,
        customer_id: str,
        customer_name: str,
        customer_mobile: str,
        category_id: str,
        channel: str = "WEB_CHAT",
        loan_account_number: Optional[str] = None,
        priority: str = "MEDIUM",
        session_id: Optional[str] = None
    ) -> BackendResponse:
        """Create a new case"""
        payload = {
            "customerName": customer_name,
            "customerMobile": customer_mobile,
            "categoryId": category_id,
            "channel": channel,
            "priority": priority
        }
        # Only include customerId if it looks like a UUID (not a mobile number)
        # Backend schema expects UUID format for customerId
        if customer_id and len(customer_id) > 15 and '-' in customer_id:
            payload["customerId"] = customer_id
        if loan_account_number:
            payload["loanAccountNumber"] = loan_account_number
        # Pass sessionId so Backend can link conversation BEFORE auto-assign
        if session_id:
            payload["sessionId"] = session_id

        logger.info(f"Creating case with payload: {payload}")
        response = await self.post("/api/v1/cases", json=payload)
        logger.info(f"Create case response: success={response.success}, data={response.data}, error={response.error}")
        return response

    async def link_case_to_conversation(
        self,
        session_id: str,
        case_id: str
    ) -> BackendResponse:
        """Link case to conversation"""
        return await self.post(
            "/api/v1/customer/chat/link-case",
            json={"sessionId": session_id, "caseId": case_id}
        )

    async def get_customer_loans(self, customer_id: str) -> BackendResponse:
        """Get customer's loans from Synoriq integration"""
        return await self.get(f"/api/v1/synoriq/customers/{customer_id}/loans")

    async def get_loan_details(
        self,
        customer_id: str,
        loan_id: str
    ) -> BackendResponse:
        """Get specific loan details"""
        return await self.get(f"/api/v1/synoriq/customers/{customer_id}/loans/{loan_id}")

    async def get_emi_schedule(
        self,
        customer_id: str,
        loan_id: str
    ) -> BackendResponse:
        """Get EMI schedule for a loan"""
        return await self.get(
            f"/api/v1/synoriq/customers/{customer_id}/loans/{loan_id}/emi-schedule"
        )

    async def get_payment_history(
        self,
        customer_id: str,
        loan_id: Optional[str] = None,
        limit: int = 10
    ) -> BackendResponse:
        """Get payment history"""
        params = {"limit": limit}
        if loan_id:
            params["loanId"] = loan_id
        return await self.get(
            f"/api/v1/synoriq/customers/{customer_id}/payments",
            params=params
        )

    async def get_customer_cases(
        self,
        customer_id: str,
        case_number: Optional[str] = None
    ) -> BackendResponse:
        """Get customer's cases/complaints"""
        params = {"customerId": customer_id}
        if case_number:
            params["caseNumber"] = case_number
        return await self.get("/api/v1/cases", params=params)


# Singleton instance
_backend_client: Optional[BackendClient] = None


def get_backend_client() -> BackendClient:
    """Get singleton backend client"""
    global _backend_client
    if _backend_client is None:
        _backend_client = BackendClient()
    return _backend_client


def reset_backend_client() -> None:
    """Reset singleton (for testing)"""
    global _backend_client
    if _backend_client:
        asyncio.create_task(_backend_client.close())
    _backend_client = None

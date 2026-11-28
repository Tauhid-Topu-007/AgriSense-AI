import hmac

from fastapi import Header, HTTPException, status

from app.core.config import settings


def require_service_token(x_service_token: str = Header(default="")) -> None:
    """Internal endpoints are only callable by the Node.js backend."""
    expected = settings.service_api_key
    if not expected:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "SERVICE_API_KEY is not configured")
    if not hmac.compare_digest(x_service_token, expected):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid service token")

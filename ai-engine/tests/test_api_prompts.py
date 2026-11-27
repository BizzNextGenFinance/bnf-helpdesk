"""
Tests for Admin API Endpoints
"""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.prompts import reset_prompt_manager


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture(autouse=True)
def reset():
    reset_prompt_manager()
    yield
    reset_prompt_manager()


class TestAdminAPI:
    """Tests for /api/v1/admin endpoints"""

    def test_reload_prompts(self, client):
        response = client.post("/api/v1/admin/prompts/reload")
        assert response.status_code == 200
        assert response.json()["success"] is True

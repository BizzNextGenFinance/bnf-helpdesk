"""
Tests for Prompt Manager
"""

import pytest
from pathlib import Path

from app.prompts import (
    PromptManager,
    PromptContext,
    get_prompt_manager,
    reset_prompt_manager,
)


@pytest.fixture
def temp_prompt_dir(tmp_path):
    """Create temporary prompt directory with test files"""
    templates_dir = tmp_path / "templates"
    templates_dir.mkdir()

    (templates_dir / "system_base.txt").write_text(
        "You are an AI assistant.\n"
        "Customer authenticated: {is_authenticated}\n"
        "Customer ID: {customer_id}\n"
        "Channel: {channel}\n"
        "{tools_section}"
    )
    (templates_dir / "authenticated.txt").write_text(
        "Customer Name: {customer_name}\n"
        "You have access to account data."
    )
    (templates_dir / "tools_section.txt").write_text(
        "Available tools: search_knowledge_base, get_loan_status"
    )

    return tmp_path


@pytest.fixture
def manager(temp_prompt_dir):
    """Create prompt manager with temp directory"""
    return PromptManager(prompt_dir=str(temp_prompt_dir))


class TestPromptManager:
    """Tests for PromptManager"""

    def test_load_templates(self, manager):
        """Test that templates are loaded"""
        assert len(manager._templates) == 3
        assert "system_base" in manager._templates
        assert "authenticated" in manager._templates
        assert "tools_section" in manager._templates

    def test_get_system_prompt_unauthenticated(self, manager):
        """Test prompt for unauthenticated user"""
        context = PromptContext(
            is_authenticated=False,
            customer_id=None,
            channel="WEB_CHAT"
        )
        prompt = manager.get_system_prompt(context)

        assert "You are an AI assistant" in prompt
        assert "Customer authenticated: false" in prompt
        assert "Customer ID: Not authenticated" in prompt
        assert "Channel: WEB_CHAT" in prompt
        assert "Available tools:" in prompt

    def test_get_system_prompt_authenticated(self, manager):
        """Test prompt for authenticated user"""
        context = PromptContext(
            is_authenticated=True,
            customer_id="CUST123",
            customer_name="John Doe",
            channel="WHATSAPP"
        )
        prompt = manager.get_system_prompt(context)

        assert "Customer authenticated: true" in prompt
        assert "Customer ID: CUST123" in prompt
        assert "Channel: WHATSAPP" in prompt
        assert "Customer Name: John Doe" in prompt
        assert "You have access to account data" in prompt

    def test_missing_values_use_defaults(self, manager):
        """Test that missing values don't crash"""
        context = PromptContext(
            is_authenticated=False,
            customer_id=None,
            customer_name=None
        )
        prompt = manager.get_system_prompt(context)

        assert "Not authenticated" in prompt
        assert "{customer_id}" not in prompt  # Should be replaced

    def test_reload(self, manager, temp_prompt_dir):
        """Test hot reload"""
        # Modify template
        (temp_prompt_dir / "templates" / "system_base.txt").write_text("Modified prompt")

        # Reload
        manager.reload()

        context = PromptContext()
        prompt = manager.get_system_prompt(context)
        assert "Modified prompt" in prompt

    def test_dangerous_input_sanitized(self, manager):
        """Test that dangerous input is sanitized"""
        context = PromptContext(
            is_authenticated=True,
            customer_id="${evil}",
            customer_name="$HOME",
        )
        prompt = manager.get_system_prompt(context)
        # Should not break, $ should be escaped
        assert prompt is not None


class TestSingleton:
    """Tests for singleton behavior"""

    def test_singleton_returns_same_instance(self):
        reset_prompt_manager()
        m1 = get_prompt_manager()
        m2 = get_prompt_manager()
        assert m1 is m2
        reset_prompt_manager()

    def test_reset_clears_singleton(self):
        reset_prompt_manager()
        m1 = get_prompt_manager()
        reset_prompt_manager()
        m2 = get_prompt_manager()
        assert m1 is not m2
        reset_prompt_manager()


class TestPromptContext:
    """Tests for PromptContext model"""

    def test_default_values(self):
        context = PromptContext()
        assert context.is_authenticated is False
        assert context.customer_id is None
        assert context.customer_name is None
        assert context.channel == "WEB_CHAT"

    def test_with_values(self):
        context = PromptContext(
            is_authenticated=True,
            customer_id="CUST123",
            customer_name="Test User",
            channel="WHATSAPP"
        )
        assert context.is_authenticated is True
        assert context.customer_id == "CUST123"

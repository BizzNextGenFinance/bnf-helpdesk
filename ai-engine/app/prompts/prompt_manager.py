"""
Prompt Manager Service

Loads system prompt from template files and injects variables.
Simple and straightforward - no versioning complexity.
"""

from pathlib import Path
from string import Template
from typing import Dict, List, Optional

from pydantic import BaseModel, Field

from app.core import settings, logger


class PromptContext(BaseModel):
    """Variables to inject into prompt"""
    is_authenticated: bool = False
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None
    channel: str = "WEB_CHAT"


class PromptManager:
    """
    Loads prompt templates from files and injects variables.

    Templates location: app/prompts/templates/
    - system_base.txt: Main system prompt
    - authenticated.txt: Added when customer is authenticated
    - tools_section.txt: List of available tools
    """

    def __init__(self, prompt_dir: Optional[str] = None):
        self._prompt_dir = Path(prompt_dir or settings.PROMPT_DIR)
        self._templates: Dict[str, str] = {}
        self._load_templates()

    def _load_templates(self) -> None:
        """Load all template files from templates directory"""
        templates_dir = self._prompt_dir / "templates"

        template_files = ["system_base.txt", "authenticated.txt", "tools_section.txt"]

        for filename in template_files:
            filepath = templates_dir / filename
            name = filename.replace(".txt", "")

            if filepath.exists():
                self._templates[name] = filepath.read_text(encoding="utf-8")
                logger.debug(f"Loaded template: {name}")
            else:
                logger.warning(f"Template not found: {filepath}")
                self._templates[name] = ""

        logger.info(f"Loaded {len(self._templates)} prompt templates")

    def _sanitize_value(self, value: str) -> str:
        """Escape $ to prevent template injection"""
        if not value:
            return value
        return value.replace('$', '$$')

    def _inject_variables(self, template: str, context: PromptContext) -> str:
        """Replace {variable} placeholders with actual values"""
        variables = {
            "is_authenticated": str(context.is_authenticated).lower(),
            "customer_id": self._sanitize_value(context.customer_id or "Not authenticated"),
            "customer_name": self._sanitize_value(context.customer_name or "Unknown"),
            "channel": self._sanitize_value(context.channel),
        }

        # Convert {var} to ${var} for string.Template
        template_converted = template.replace("{", "${").replace("}", "}")

        try:
            return Template(template_converted).safe_substitute(variables)
        except Exception as e:
            logger.warning(f"Template substitution failed: {e}")
            # Fallback to simple replace
            result = template
            for key, value in variables.items():
                result = result.replace(f"{{{key}}}", value)
            return result

    def get_system_prompt(self, context: PromptContext) -> str:
        """
        Build complete system prompt with injected variables.

        Returns the full prompt ready to send to LLM.
        """
        # Start with base prompt
        base = self._templates.get("system_base", "")
        tools = self._templates.get("tools_section", "")

        # Insert tools section
        prompt = base.replace("{tools_section}", tools)

        # Add authenticated section if customer is verified
        if context.is_authenticated:
            auth_section = self._templates.get("authenticated", "")
            if auth_section:
                prompt = prompt + "\n\n" + auth_section

        # Inject variables
        prompt = self._inject_variables(prompt, context)

        return prompt.strip()

    def reload(self) -> None:
        """Reload templates from disk (hot reload)"""
        self._load_templates()
        logger.info("Prompt templates reloaded")


# Singleton
_manager: Optional[PromptManager] = None


def get_prompt_manager() -> PromptManager:
    """Get singleton prompt manager"""
    global _manager
    if _manager is None:
        _manager = PromptManager()
    return _manager


def reset_prompt_manager() -> None:
    """Reset singleton (for testing)"""
    global _manager
    _manager = None

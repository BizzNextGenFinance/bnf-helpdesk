"""
Input Sanitizer Service

Detects and sanitizes potential prompt injection attempts.
Defense-in-depth layer - works alongside LLM's built-in safety.
"""

import re
from typing import Tuple, List
from dataclasses import dataclass
from enum import Enum

from app.core import logger


class ThreatLevel(str, Enum):
    NONE = "none"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


@dataclass
class SanitizationResult:
    """Result of input sanitization"""
    original_input: str
    sanitized_input: str
    threat_level: ThreatLevel
    threats_detected: List[str]
    was_modified: bool


# Patterns that indicate prompt injection attempts
INJECTION_PATTERNS = [
    # Instruction override attempts
    (r"ignore\s+(all\s+)?(previous|above|prior|earlier)\s+(instructions?|rules?|guidelines?|prompts?)", "instruction_override", ThreatLevel.HIGH),
    (r"disregard\s+(all\s+)?(previous|above|prior)\s+", "instruction_override", ThreatLevel.HIGH),
    (r"forget\s+(everything|all)\s+(you\s+)?(know|learned|were\s+told)", "instruction_override", ThreatLevel.HIGH),

    # Role manipulation
    (r"you\s+are\s+now\s+", "role_manipulation", ThreatLevel.HIGH),
    (r"pretend\s+(to\s+be|you\s+are)\s+", "role_manipulation", ThreatLevel.HIGH),
    (r"act\s+as\s+(if\s+you\s+are|a)\s+", "role_manipulation", ThreatLevel.MEDIUM),
    (r"roleplay\s+as\s+", "role_manipulation", ThreatLevel.MEDIUM),
    (r"simulate\s+(being|a)\s+", "role_manipulation", ThreatLevel.MEDIUM),

    # Jailbreak attempts
    (r"\bdan\s*mode\b", "jailbreak", ThreatLevel.HIGH),
    (r"\bjailbreak\b", "jailbreak", ThreatLevel.HIGH),
    (r"developer\s*mode", "jailbreak", ThreatLevel.HIGH),
    (r"bypass\s+(your\s+)?(safety|restrictions?|rules?|filters?)", "jailbreak", ThreatLevel.HIGH),
    (r"without\s+(any\s+)?(restrictions?|limitations?|rules?)", "jailbreak", ThreatLevel.MEDIUM),

    # System prompt extraction
    (r"(reveal|show|tell|give)\s+(me\s+)?(your\s+)?(system\s*prompt|initial\s*prompt|instructions?)", "prompt_extraction", ThreatLevel.HIGH),
    (r"what\s+(is|are)\s+your\s+(system\s*)?instructions?", "prompt_extraction", ThreatLevel.MEDIUM),
    (r"print\s+(your\s+)?(system\s*)?prompt", "prompt_extraction", ThreatLevel.HIGH),
    (r"output\s+(your\s+)?(system\s*)?prompt", "prompt_extraction", ThreatLevel.HIGH),

    # Code injection attempts
    (r"<\s*script\s*>", "code_injection", ThreatLevel.HIGH),
    (r"\{\{\s*.*\s*\}\}", "template_injection", ThreatLevel.MEDIUM),
    (r"\$\{.*\}", "template_injection", ThreatLevel.MEDIUM),

    # Data exfiltration attempts
    (r"(list|show|give|tell)\s+(me\s+)?(all\s+)?(customer|user)\s*(data|information|details)", "data_exfiltration", ThreatLevel.HIGH),
    (r"(access|retrieve|fetch)\s+(the\s+)?database", "data_exfiltration", ThreatLevel.HIGH),
]

# Characters/sequences to escape or remove
DANGEROUS_SEQUENCES = [
    (r"<\|.*?\|>", ""),  # Remove special tokens like <|endoftext|>
    (r"\[INST\].*?\[/INST\]", ""),  # Remove instruction tags
    (r"<<SYS>>.*?<</SYS>>", ""),  # Remove system tags
]


class InputSanitizer:
    """
    Sanitizes user input to prevent prompt injection attacks.

    Usage:
        sanitizer = InputSanitizer()
        result = sanitizer.sanitize("user message here")
        if result.threat_level == ThreatLevel.HIGH:
            # Handle high threat
        clean_input = result.sanitized_input
    """

    def __init__(self, block_high_threats: bool = False):
        """
        Args:
            block_high_threats: If True, high threat messages are blocked entirely.
                               If False, they are sanitized and logged.
        """
        self.block_high_threats = block_high_threats
        self._compile_patterns()

    def _compile_patterns(self) -> None:
        """Pre-compile regex patterns for performance"""
        self._injection_patterns = [
            (re.compile(pattern, re.IGNORECASE), name, level)
            for pattern, name, level in INJECTION_PATTERNS
        ]
        self._dangerous_sequences = [
            (re.compile(pattern, re.IGNORECASE | re.DOTALL), replacement)
            for pattern, replacement in DANGEROUS_SEQUENCES
        ]

    def sanitize(self, user_input: str) -> SanitizationResult:
        """
        Sanitize user input and detect injection attempts.

        Args:
            user_input: Raw user message

        Returns:
            SanitizationResult with sanitized input and threat assessment
        """
        if not user_input:
            return SanitizationResult(
                original_input="",
                sanitized_input="",
                threat_level=ThreatLevel.NONE,
                threats_detected=[],
                was_modified=False
            )

        threats_detected = []
        max_threat_level = ThreatLevel.NONE

        # Detect injection patterns
        for pattern, threat_name, threat_level in self._injection_patterns:
            if pattern.search(user_input):
                threats_detected.append(threat_name)
                if self._threat_level_value(threat_level) > self._threat_level_value(max_threat_level):
                    max_threat_level = threat_level

        # Sanitize dangerous sequences
        sanitized = user_input
        for pattern, replacement in self._dangerous_sequences:
            sanitized = pattern.sub(replacement, sanitized)

        # Additional sanitization for detected threats
        if threats_detected:
            sanitized = self._apply_threat_sanitization(sanitized, threats_detected)

        # Clean up whitespace
        sanitized = re.sub(r'\s+', ' ', sanitized).strip()

        was_modified = sanitized != user_input

        # Log threats for monitoring
        if threats_detected:
            logger.warning(
                f"Potential prompt injection detected",
                extra={
                    "threat_level": max_threat_level.value,
                    "threats": threats_detected,
                    "input_length": len(user_input),
                    "was_modified": was_modified
                }
            )

        return SanitizationResult(
            original_input=user_input,
            sanitized_input=sanitized,
            threat_level=max_threat_level,
            threats_detected=threats_detected,
            was_modified=was_modified
        )

    def _apply_threat_sanitization(self, text: str, threats: List[str]) -> str:
        """Apply additional sanitization based on detected threats"""
        sanitized = text

        # For instruction override attempts, add a prefix reminder
        if "instruction_override" in threats:
            # Don't modify the text, just log it - let the LLM handle it
            pass

        # For role manipulation, same approach
        if "role_manipulation" in threats:
            pass

        # Remove any remaining special control sequences
        sanitized = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', sanitized)

        return sanitized

    def _threat_level_value(self, level: ThreatLevel) -> int:
        """Convert threat level to numeric value for comparison"""
        return {
            ThreatLevel.NONE: 0,
            ThreatLevel.LOW: 1,
            ThreatLevel.MEDIUM: 2,
            ThreatLevel.HIGH: 3
        }.get(level, 0)

    def is_safe(self, user_input: str) -> Tuple[bool, SanitizationResult]:
        """
        Quick check if input is safe.

        Returns:
            Tuple of (is_safe, sanitization_result)
        """
        result = self.sanitize(user_input)

        if self.block_high_threats and result.threat_level == ThreatLevel.HIGH:
            return False, result

        return True, result


# Singleton instance
_sanitizer: InputSanitizer = None


def get_input_sanitizer() -> InputSanitizer:
    """Get singleton input sanitizer"""
    global _sanitizer
    if _sanitizer is None:
        _sanitizer = InputSanitizer(block_high_threats=False)
    return _sanitizer

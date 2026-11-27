"""
Pytest configuration and fixtures for AI Engine tests.
"""

import pytest
import sys
from pathlib import Path

# Add app to path
sys.path.insert(0, str(Path(__file__).parent.parent))


@pytest.fixture(scope="session")
def app_path():
    """Return the app root path"""
    return Path(__file__).parent.parent / "app"

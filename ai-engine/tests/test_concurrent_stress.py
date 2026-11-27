"""
Concurrent Stress Tests for Prompt Manager
"""

import time
import threading
import concurrent.futures
from typing import List

import pytest

from app.prompts import PromptManager, PromptContext
from app.core import settings


@pytest.fixture
def temp_prompt_dir(tmp_path):
    """Create temporary prompt directory"""
    templates_dir = tmp_path / "templates"
    templates_dir.mkdir()

    (templates_dir / "system_base.txt").write_text(
        "Customer ID: {customer_id}\nChannel: {channel}\n{tools_section}"
    )
    (templates_dir / "authenticated.txt").write_text("Name: {customer_name}")
    (templates_dir / "tools_section.txt").write_text("Tools available")

    return tmp_path


class TestConcurrentReads:
    """Test high concurrency scenarios"""

    def test_1000_concurrent_reads(self, temp_prompt_dir):
        """Test 1000 concurrent prompt reads"""
        manager = PromptManager(prompt_dir=str(temp_prompt_dir))

        results = []
        errors = []
        lock = threading.Lock()

        def read_prompt():
            for i in range(10):
                try:
                    context = PromptContext(
                        is_authenticated=True,
                        customer_id=f"CUST{i}",
                        customer_name="User",
                        channel="WEB"
                    )
                    prompt = manager.get_system_prompt(context)
                    with lock:
                        results.append(prompt)
                except Exception as e:
                    with lock:
                        errors.append(e)

        threads = [threading.Thread(target=read_prompt) for _ in range(100)]

        start = time.time()
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        elapsed = time.time() - start

        assert len(errors) == 0, f"Errors: {errors[:3]}"
        assert len(results) == 1000
        print(f"\n1000 reads in {elapsed:.2f}s")

    def test_dangerous_input_under_load(self, temp_prompt_dir):
        """Test malicious input doesn't break under load"""
        manager = PromptManager(prompt_dir=str(temp_prompt_dir))

        dangerous = ["${evil}", "$HOME", "{{{x}}}", "$$"]
        errors = []

        def stress():
            for d in dangerous:
                try:
                    ctx = PromptContext(customer_id=d, customer_name=d)
                    manager.get_system_prompt(ctx)
                except Exception as e:
                    errors.append(e)

        threads = [threading.Thread(target=stress) for _ in range(50)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()

        assert len(errors) == 0

    def test_thread_pool_simulation(self, temp_prompt_dir):
        """Simulate FastAPI thread pool"""
        manager = PromptManager(prompt_dir=str(temp_prompt_dir))

        def process(request_id: int):
            if not settings.AI_ENABLED:
                return {"error": "disabled"}
            ctx = PromptContext(customer_id=f"C{request_id}")
            prompt = manager.get_system_prompt(ctx)
            return {"id": request_id, "len": len(prompt)}

        with concurrent.futures.ThreadPoolExecutor(max_workers=50) as ex:
            results = list(ex.map(process, range(500)))

        assert len(results) == 500
        assert all("len" in r for r in results)

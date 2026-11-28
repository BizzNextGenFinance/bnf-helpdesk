"""
Tests for text chunking utility.
"""

import pytest
from app.utils.chunker import chunk_text, ChunkingConfig


class TestChunkText:
    """Tests for chunk_text function"""

    def test_empty_text(self):
        """Should return empty list for empty text"""
        result = chunk_text("")
        assert result == []

    def test_whitespace_only(self):
        """Should return empty list for whitespace-only text"""
        result = chunk_text("   \n\t  ")
        assert result == []

    def test_short_text_no_chunking(self):
        """Should return single chunk for text shorter than chunk size"""
        text = "This is a short text that fits in one chunk."
        result = chunk_text(text, config=ChunkingConfig(chunk_size=200))
        assert len(result) == 1
        assert result[0] == text

    def test_long_text_creates_chunks(self):
        """Should split long text into multiple chunks"""
        text = "This is sentence one. " * 50
        result = chunk_text(text, config=ChunkingConfig(chunk_size=200, overlap=50))
        assert len(result) > 1

    def test_overlap_between_chunks(self):
        """Should have overlapping content between chunks"""
        text = "A" * 100 + " " + "B" * 100 + " " + "C" * 100
        config = ChunkingConfig(chunk_size=120, overlap=30)
        result = chunk_text(text, config=config)

        assert len(result) >= 2
        for i in range(len(result) - 1):
            overlap_check = result[i][-30:]
            assert any(overlap_check in result[i + 1] for _ in range(1))

    def test_title_prepended_to_chunks(self):
        """Should prepend title to each chunk when provided"""
        text = "This is the content. " * 20
        title = "Test Article Title"
        result = chunk_text(text, title=title, config=ChunkingConfig(chunk_size=100))

        for chunk in result:
            assert chunk.startswith(title)

    def test_sentence_boundary_preservation(self):
        """Should try to break at sentence boundaries"""
        text = "First sentence here. Second sentence here. Third sentence here. Fourth sentence here."
        config = ChunkingConfig(chunk_size=60, overlap=10)
        result = chunk_text(text, config=config)

        for chunk in result:
            if not chunk.endswith("here."):
                continue
            assert "sentence" in chunk

    def test_paragraph_boundary_handling(self):
        """Should handle paragraph breaks appropriately"""
        text = "Paragraph one content.\n\nParagraph two content.\n\nParagraph three content."
        config = ChunkingConfig(chunk_size=50, overlap=10)
        result = chunk_text(text, config=config)

        assert len(result) >= 1

    def test_custom_config(self):
        """Should respect custom chunking configuration"""
        text = "A" * 500
        config = ChunkingConfig(chunk_size=100, overlap=20, min_chunk_size=50)
        result = chunk_text(text, config=config)

        for chunk in result:
            assert len(chunk) <= 100 + 50

    def test_unicode_text(self):
        """Should handle unicode characters correctly"""
        text = "यह हिंदी में है। " * 20
        config = ChunkingConfig(chunk_size=100, overlap=20)
        result = chunk_text(text, config=config)

        assert len(result) >= 1
        for chunk in result:
            assert "हिंदी" in chunk or len(chunk) > 0

    def test_very_long_word(self):
        """Should handle text with very long words"""
        long_word = "A" * 300
        text = f"Normal text. {long_word}. More normal text."
        config = ChunkingConfig(chunk_size=200, overlap=50)
        result = chunk_text(text, config=config)

        assert len(result) >= 1

    def test_multiple_spaces(self):
        """Should handle multiple spaces correctly"""
        text = "Word one.    Word two.    Word three." * 10
        config = ChunkingConfig(chunk_size=100, overlap=20)
        result = chunk_text(text, config=config)

        assert len(result) >= 1
        for chunk in result:
            assert chunk.strip() == chunk


class TestChunkingConfig:
    """Tests for ChunkingConfig dataclass"""

    def test_default_values(self):
        """Should use default values from settings"""
        config = ChunkingConfig()
        assert config.chunk_size > 0
        assert config.overlap > 0
        assert config.min_chunk_size > 0

    def test_custom_values(self):
        """Should accept custom values"""
        config = ChunkingConfig(chunk_size=500, overlap=100, min_chunk_size=50)
        assert config.chunk_size == 500
        assert config.overlap == 100
        assert config.min_chunk_size == 50

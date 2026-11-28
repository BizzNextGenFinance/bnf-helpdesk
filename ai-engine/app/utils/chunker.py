"""
Text Chunking Utility

Splits large text documents into smaller, overlapping chunks
for vector embedding and similarity search.
"""

import re
from dataclasses import dataclass
from typing import List, Optional

from app.core.config import settings


@dataclass
class ChunkingConfig:
    """Configuration for text chunking"""
    chunk_size: int = settings.CHUNK_SIZE
    overlap: int = settings.CHUNK_OVERLAP
    min_chunk_size: int = 100


def chunk_text(
    text: str,
    title: Optional[str] = None,
    config: Optional[ChunkingConfig] = None,
) -> List[str]:
    """
    Split text into overlapping chunks for embedding.

    Strategy:
    - Tries to break at sentence boundaries for coherence
    - Includes overlap to maintain context between chunks
    - Optionally prepends title to each chunk for context

    Args:
        text: The text to chunk
        title: Optional title to prepend to each chunk
        config: Chunking configuration (uses defaults if not provided)

    Returns:
        List of text chunks
    """
    if config is None:
        config = ChunkingConfig()

    text = text.strip()
    if not text:
        return []

    prefix = f"{title}\n\n" if title else ""
    prefix_len = len(prefix)
    effective_chunk_size = config.chunk_size - prefix_len

    if effective_chunk_size < config.min_chunk_size:
        effective_chunk_size = config.chunk_size

    if len(text) <= effective_chunk_size:
        return [f"{prefix}{text}" if title else text]

    chunks = []
    start = 0

    while start < len(text):
        end = start + effective_chunk_size

        if end >= len(text):
            chunk = text[start:].strip()
            if chunk:
                chunks.append(f"{prefix}{chunk}" if title else chunk)
            break

        boundary = _find_sentence_boundary(text, start, end)
        if boundary > start + (effective_chunk_size // 2):
            end = boundary

        chunk = text[start:end].strip()
        if chunk:
            chunks.append(f"{prefix}{chunk}" if title else chunk)

        start = end - config.overlap
        if start <= 0 and len(chunks) > 0:
            start = end

    return chunks


def _find_sentence_boundary(text: str, start: int, end: int) -> int:
    """
    Find the best sentence boundary position within the range.

    Looks for sentence-ending punctuation followed by space or newline.
    Falls back to other natural breaks if no sentence boundary found.
    """
    search_text = text[start:end]

    sentence_endings = list(re.finditer(r'[.!?]\s', search_text))
    if sentence_endings:
        last_match = sentence_endings[-1]
        return start + last_match.end()

    newlines = list(re.finditer(r'\n\s*\n', search_text))
    if newlines:
        last_match = newlines[-1]
        return start + last_match.end()

    newline = search_text.rfind('\n')
    if newline > len(search_text) // 2:
        return start + newline + 1

    return end

"""
Text Chunking Utility

Splits large text documents into smaller, overlapping chunks
for vector embedding and similarity search.

Features:
- Structure-aware: keeps tables together
- Section-aware: respects heading boundaries
- Semantic chunking: breaks at natural boundaries
"""

import re
from dataclasses import dataclass
from typing import List, Optional, Tuple

from app.core.config import settings


@dataclass
class ChunkingConfig:
    """Configuration for text chunking"""
    chunk_size: int = settings.CHUNK_SIZE
    overlap: int = settings.CHUNK_OVERLAP
    min_chunk_size: int = 100
    preserve_tables: bool = True
    respect_sections: bool = True


@dataclass
class ContentBlock:
    """Represents a logical block of content"""
    content: str
    block_type: str  # 'text', 'table', 'heading'
    heading_context: Optional[str] = None


def chunk_text(
    text: str,
    title: Optional[str] = None,
    config: Optional[ChunkingConfig] = None,
) -> List[str]:
    """
    Split text into overlapping chunks for embedding.

    Strategy:
    - First splits into logical blocks (tables, sections, paragraphs)
    - Keeps tables together as single chunks when possible
    - Includes section heading context in chunks
    - Falls back to sentence boundary chunking for large text blocks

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

    # Simple path: text is small enough for single chunk
    if len(text) <= effective_chunk_size:
        return [f"{prefix}{text}" if title else text]

    # Structure-aware chunking
    if config.preserve_tables or config.respect_sections:
        blocks = _split_into_blocks(text)
        chunks = _chunk_blocks(
            blocks,
            effective_chunk_size,
            config.overlap,
            config.min_chunk_size
        )
    else:
        # Fall back to simple chunking
        chunks = _simple_chunk(text, effective_chunk_size, config.overlap)

    # Add title prefix if provided
    if title:
        chunks = [f"{prefix}{chunk}" for chunk in chunks]

    return chunks


def _split_into_blocks(text: str) -> List[ContentBlock]:
    """
    Split text into logical content blocks.

    Identifies:
    - Tables (markdown format with | delimiters)
    - Section headings (## style)
    - Regular text paragraphs
    """
    blocks = []
    current_heading = None

    # Split by double newlines to get paragraphs
    segments = re.split(r'\n\s*\n', text)

    for segment in segments:
        segment = segment.strip()
        if not segment:
            continue

        # Check if it's a markdown table
        if _is_markdown_table(segment):
            blocks.append(ContentBlock(
                content=segment,
                block_type='table',
                heading_context=current_heading
            ))

        # Check if it's a key-value block (** style)
        elif _is_key_value_block(segment):
            blocks.append(ContentBlock(
                content=segment,
                block_type='table',  # Treat as table for chunking purposes
                heading_context=current_heading
            ))

        # Check if it's a heading
        elif _is_heading(segment):
            current_heading = segment.lstrip('#').strip()
            blocks.append(ContentBlock(
                content=segment,
                block_type='heading',
                heading_context=None
            ))

        # Regular text
        else:
            blocks.append(ContentBlock(
                content=segment,
                block_type='text',
                heading_context=current_heading
            ))

    return blocks


def _is_markdown_table(text: str) -> bool:
    """Check if text is a markdown table"""
    lines = text.strip().split('\n')
    if len(lines) < 2:
        return False

    # Check for pipe delimiters and separator row
    has_pipes = all('|' in line for line in lines[:3] if line.strip())
    has_separator = any(re.match(r'^\|?\s*[-:]+\s*\|', line) for line in lines)

    return has_pipes and has_separator


def _is_key_value_block(text: str) -> bool:
    """Check if text is a key-value block (** bold keys)"""
    lines = text.strip().split('\n')
    if len(lines) < 2:
        return False

    # Check for **Key**: Value pattern
    kv_pattern = r'^\*\*[^*]+\*\*:'
    matches = sum(1 for line in lines if re.match(kv_pattern, line))

    return matches >= len(lines) * 0.5


def _is_heading(text: str) -> bool:
    """Check if text is a section heading"""
    text = text.strip()

    # Markdown heading
    if re.match(r'^#{1,6}\s+', text):
        return True

    # Short ALL CAPS line
    if len(text) < 60 and text.isupper() and not '|' in text:
        return True

    # Short line ending with colon
    if len(text) < 60 and text.endswith(':') and '\n' not in text:
        return True

    return False


def _chunk_blocks(
    blocks: List[ContentBlock],
    chunk_size: int,
    overlap: int,
    min_size: int
) -> List[str]:
    """
    Convert content blocks into chunks, respecting structure.

    Rules:
    - Tables that fit in chunk_size are kept whole
    - Large tables are chunked by rows
    - Text blocks use sentence boundary chunking
    - Heading context is preserved
    """
    chunks = []
    buffer = []
    buffer_size = 0
    current_heading = None

    def flush_buffer():
        nonlocal buffer, buffer_size
        if buffer:
            chunk_text = "\n\n".join(buffer)
            if chunk_text.strip():
                chunks.append(chunk_text)
            buffer = []
            buffer_size = 0

    for block in blocks:
        content = block.content
        content_size = len(content)

        # Update heading context
        if block.block_type == 'heading':
            current_heading = block.heading_context or content.lstrip('#').strip()

        # Add heading context to content if available
        heading_prefix = ""
        if block.heading_context and block.block_type != 'heading':
            heading_prefix = f"[Section: {block.heading_context}]\n"
            content_size += len(heading_prefix)

        # Handle tables specially
        if block.block_type == 'table':
            # Flush existing buffer first
            if buffer:
                flush_buffer()

            if content_size <= chunk_size:
                # Table fits in one chunk
                table_content = f"{heading_prefix}{content}" if heading_prefix else content
                chunks.append(table_content)
            else:
                # Large table - chunk by rows
                table_chunks = _chunk_large_table(content, chunk_size, heading_prefix)
                chunks.extend(table_chunks)

        # Handle headings
        elif block.block_type == 'heading':
            # Headings go with the following content
            if buffer_size + content_size + 2 <= chunk_size:
                buffer.append(content)
                buffer_size += content_size + 2
            else:
                flush_buffer()
                buffer.append(content)
                buffer_size = content_size

        # Handle regular text
        else:
            full_content = f"{heading_prefix}{content}" if heading_prefix else content
            full_size = len(full_content)

            if buffer_size + full_size + 2 <= chunk_size:
                # Fits in current buffer
                buffer.append(full_content)
                buffer_size += full_size + 2
            elif full_size <= chunk_size:
                # Doesn't fit but content itself fits in a chunk
                flush_buffer()
                buffer.append(full_content)
                buffer_size = full_size
            else:
                # Content too large - need to split it
                flush_buffer()
                text_chunks = _simple_chunk(full_content, chunk_size, overlap)
                for tc in text_chunks[:-1]:
                    chunks.append(tc)
                # Put last chunk in buffer for potential merging
                if text_chunks:
                    buffer.append(text_chunks[-1])
                    buffer_size = len(text_chunks[-1])

    # Flush remaining buffer
    flush_buffer()

    # Remove very small chunks by merging
    chunks = _merge_small_chunks(chunks, min_size, chunk_size)

    return chunks


def _chunk_large_table(
    table_content: str,
    chunk_size: int,
    heading_prefix: str = ""
) -> List[str]:
    """
    Chunk a large table by rows while preserving header.
    """
    lines = table_content.strip().split('\n')

    if len(lines) < 3:
        return [f"{heading_prefix}{table_content}" if heading_prefix else table_content]

    # Extract header (first row + separator)
    header_lines = lines[:2]
    header = "\n".join(header_lines)
    header_size = len(header) + len(heading_prefix) + 4  # +4 for newlines

    data_rows = lines[2:]
    chunks = []
    current_rows = []
    current_size = header_size

    for row in data_rows:
        row_size = len(row) + 1

        if current_size + row_size <= chunk_size:
            current_rows.append(row)
            current_size += row_size
        else:
            # Flush current chunk
            if current_rows:
                chunk = f"{heading_prefix}{header}\n" + "\n".join(current_rows)
                chunks.append(chunk)

            current_rows = [row]
            current_size = header_size + row_size

    # Flush remaining rows
    if current_rows:
        chunk = f"{heading_prefix}{header}\n" + "\n".join(current_rows)
        chunks.append(chunk)

    return chunks


def _simple_chunk(
    text: str,
    chunk_size: int,
    overlap: int
) -> List[str]:
    """
    Simple chunking with sentence boundary detection.
    Used as fallback for unstructured text.
    """
    chunks = []
    start = 0

    while start < len(text):
        end = start + chunk_size

        if end >= len(text):
            chunk = text[start:].strip()
            if chunk:
                chunks.append(chunk)
            break

        # Find sentence boundary
        boundary = _find_sentence_boundary(text, start, end)
        if boundary > start + (chunk_size // 2):
            end = boundary

        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)

        # Move start with overlap
        start = end - overlap
        if start <= 0 and len(chunks) > 0:
            start = end

    return chunks


def _find_sentence_boundary(text: str, start: int, end: int) -> int:
    """
    Find the best sentence boundary position within the range.
    """
    search_text = text[start:end]

    # Look for sentence endings
    sentence_endings = list(re.finditer(r'[.!?]\s', search_text))
    if sentence_endings:
        last_match = sentence_endings[-1]
        return start + last_match.end()

    # Look for paragraph breaks
    newlines = list(re.finditer(r'\n\s*\n', search_text))
    if newlines:
        last_match = newlines[-1]
        return start + last_match.end()

    # Fall back to any newline
    newline = search_text.rfind('\n')
    if newline > len(search_text) // 2:
        return start + newline + 1

    return end


def _merge_small_chunks(
    chunks: List[str],
    min_size: int,
    max_size: int
) -> List[str]:
    """
    Merge very small chunks with adjacent chunks.
    """
    if len(chunks) <= 1:
        return chunks

    merged = []
    i = 0

    while i < len(chunks):
        current = chunks[i]

        # If current chunk is too small and there's a next chunk
        if len(current) < min_size and i + 1 < len(chunks):
            next_chunk = chunks[i + 1]
            combined = f"{current}\n\n{next_chunk}"

            if len(combined) <= max_size:
                merged.append(combined)
                i += 2
                continue

        merged.append(current)
        i += 1

    return merged

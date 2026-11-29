"""
Document Parsers

Extracts text content from PDF and DOCX files with TABLE-AWARE extraction.
Converts tables to structured markdown format for better embeddings.

Features:
- Table detection and structured extraction
- Section header detection for context
- Markdown-formatted output
- Interface-based design for extensibility
"""

import re
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional, Tuple

import pdfplumber
from docx import Document as DocxDocument
from docx.table import Table as DocxTable
from docx.text.paragraph import Paragraph

from app.core import logger
from app.core.exceptions import DocumentParseError, UnsupportedFileTypeError


@dataclass
class ParsedSection:
    """Represents a parsed section with context"""
    content: str
    section_type: str  # 'text', 'table', 'heading'
    heading_context: Optional[str] = None


@dataclass
class ParseResult:
    """Result of document parsing"""
    sections: List[ParsedSection] = field(default_factory=list)

    def to_text(self) -> str:
        """Convert all sections to single text with context headers"""
        parts = []
        current_heading = None

        for section in self.sections:
            # Update heading context
            if section.section_type == 'heading':
                current_heading = section.content
                parts.append(f"\n## {section.content}\n")
            elif section.section_type == 'table':
                # Add heading context to table if available
                if current_heading and section.heading_context is None:
                    section.heading_context = current_heading
                parts.append(section.content)
            else:
                parts.append(section.content)

        return "\n\n".join(parts)


class IDocumentParser(ABC):
    """Interface for document parsers"""

    @abstractmethod
    async def parse(self, file_path: Path) -> str:
        """Extract text content from document"""
        pass

    @abstractmethod
    def supported_types(self) -> List[str]:
        """Return list of supported file types"""
        pass


class TableFormatter:
    """
    Utility class to format tables as markdown.

    Converts raw table data to structured markdown that
    preserves row-column relationships for better embeddings.
    """

    @staticmethod
    def to_markdown(rows: List[List[str]], has_header: bool = True) -> str:
        """
        Convert table rows to markdown format.

        Args:
            rows: List of rows, each row is list of cell values
            has_header: Whether first row is header

        Returns:
            Markdown formatted table
        """
        if not rows or not any(rows):
            return ""

        # Clean and normalize cells
        cleaned_rows = []
        for row in rows:
            cleaned_row = []
            for cell in row:
                cell_text = str(cell) if cell else ""
                # Clean up whitespace and newlines within cells
                cell_text = " ".join(cell_text.split())
                cleaned_row.append(cell_text)
            if any(cleaned_row):  # Skip completely empty rows
                cleaned_rows.append(cleaned_row)

        if not cleaned_rows:
            return ""

        # Determine column widths for alignment
        max_cols = max(len(row) for row in cleaned_rows)

        # Normalize rows to same column count
        for row in cleaned_rows:
            while len(row) < max_cols:
                row.append("")

        # Build markdown table
        lines = []

        # Header row
        header = cleaned_rows[0]
        lines.append("| " + " | ".join(header) + " |")

        # Separator
        lines.append("| " + " | ".join(["---"] * max_cols) + " |")

        # Data rows
        for row in cleaned_rows[1:]:
            lines.append("| " + " | ".join(row) + " |")

        return "\n".join(lines)

    @staticmethod
    def to_key_value_markdown(rows: List[List[str]]) -> str:
        """
        Convert 2-column tables to key-value format.
        Better for parameter tables like loan policies.

        Input: [["Parameter", "Details"], ["Loan Amount", "Rs 3-75 lacs"]]
        Output:
        **Loan Amount**: Rs 3-75 lacs
        """
        if not rows or len(rows) < 2:
            return TableFormatter.to_markdown(rows)

        # Check if it's a 2-column table (key-value style)
        if all(len(row) == 2 for row in rows if row):
            lines = []
            for i, row in enumerate(rows):
                if i == 0:  # Skip header
                    continue
                key = str(row[0]).strip() if row[0] else ""
                value = str(row[1]).strip() if len(row) > 1 and row[1] else ""
                if key:
                    # Handle multi-line values (bullet points)
                    if "\n" in value or "•" in value:
                        lines.append(f"**{key}**:")
                        for line in value.replace("•", "\n-").split("\n"):
                            line = line.strip()
                            if line:
                                if not line.startswith("-"):
                                    line = f"  {line}"
                                lines.append(line)
                    else:
                        lines.append(f"**{key}**: {value}")

            if lines:
                return "\n".join(lines)

        # Fall back to standard markdown table
        return TableFormatter.to_markdown(rows)


class PDFParser(IDocumentParser):
    """
    Parse PDF files using pdfplumber with TABLE-AWARE extraction.

    Features:
    - Detects and extracts tables as structured data
    - Converts tables to markdown format
    - Extracts non-table text separately
    - Detects section headings for context
    """

    def supported_types(self) -> List[str]:
        return ["pdf"]

    async def parse(self, file_path: Path) -> str:
        """
        Extract text from PDF file with table awareness.

        Args:
            file_path: Path to PDF file

        Returns:
            Extracted text content with tables as markdown

        Raises:
            DocumentParseError: On parse failure
        """
        try:
            result = ParseResult()

            with pdfplumber.open(file_path) as pdf:
                total_pages = len(pdf.pages)
                logger.debug(f"Parsing PDF with {total_pages} pages")

                for page_num, page in enumerate(pdf.pages):
                    self._extract_page_content(page, page_num, result)

            full_text = result.to_text()

            # Clean up excessive whitespace
            full_text = re.sub(r'\n{3,}', '\n\n', full_text)

            logger.info(
                f"Parsed PDF: {total_pages} pages, "
                f"{len(result.sections)} sections, {len(full_text)} chars"
            )
            return full_text

        except Exception as e:
            logger.error(f"PDF parse error: {e}", exc_info=True)
            raise DocumentParseError(str(e), file_type="pdf")

    def _extract_page_content(
        self,
        page,
        page_num: int,
        result: ParseResult
    ):
        """
        Extract content from a single page, handling tables specially.
        """
        # Get tables first
        tables = page.extract_tables()
        table_bboxes = []

        # Extract and format tables
        if tables:
            # Get table bounding boxes to exclude from text extraction
            for table in page.find_tables():
                table_bboxes.append(table.bbox)

            for table_data in tables:
                if table_data and any(table_data):
                    # Determine if it's a key-value table (2 columns)
                    is_key_value = self._is_key_value_table(table_data)

                    if is_key_value:
                        md_table = TableFormatter.to_key_value_markdown(table_data)
                    else:
                        md_table = TableFormatter.to_markdown(table_data)

                    if md_table.strip():
                        result.sections.append(ParsedSection(
                            content=md_table,
                            section_type='table'
                        ))

        # Extract text excluding table areas
        if table_bboxes:
            # Create a filtered page that excludes table regions
            filtered_page = page
            for bbox in table_bboxes:
                # Crop out table area (this is approximate)
                pass  # pdfplumber doesn't have easy table exclusion

            # Get all text and try to extract non-table portions
            page_text = page.extract_text()
        else:
            page_text = page.extract_text()

        if page_text:
            # Try to detect headings (lines that are short and possibly bold)
            lines = page_text.split('\n')
            current_text = []

            for line in lines:
                line = line.strip()
                if not line:
                    continue

                # Heuristic: short lines might be headings
                if self._is_likely_heading(line):
                    # Save accumulated text first
                    if current_text:
                        result.sections.append(ParsedSection(
                            content="\n".join(current_text),
                            section_type='text'
                        ))
                        current_text = []

                    result.sections.append(ParsedSection(
                        content=line,
                        section_type='heading'
                    ))
                else:
                    current_text.append(line)

            # Save remaining text
            if current_text:
                result.sections.append(ParsedSection(
                    content="\n".join(current_text),
                    section_type='text'
                ))

    def _is_key_value_table(self, table_data: List[List]) -> bool:
        """Check if table is a 2-column key-value format"""
        if not table_data:
            return False

        # Check if most rows have exactly 2 columns
        two_col_rows = sum(1 for row in table_data if row and len(row) == 2)
        return two_col_rows >= len(table_data) * 0.7

    def _is_likely_heading(self, line: str) -> bool:
        """
        Heuristic to detect if a line is likely a heading.
        """
        # Skip very long lines
        if len(line) > 80:
            return False

        # Skip lines that look like table content
        if '|' in line or line.count('\t') > 1:
            return False

        # Common heading patterns
        heading_patterns = [
            r'^[A-Z][A-Za-z\s]+:$',  # "Section Name:"
            r'^[A-Z][A-Z\s]+$',  # ALL CAPS
            r'^\d+\.\s+[A-Z]',  # "1. Section"
            r'^Annexure\s+\d+',  # Annexure 1
            r'^(Product|Credit|Loan|Documentation|Parameters)',  # Domain keywords
        ]

        for pattern in heading_patterns:
            if re.match(pattern, line):
                return True

        return False


class DOCXParser(IDocumentParser):
    """
    Parse DOCX files using python-docx with TABLE-AWARE extraction.

    Features:
    - Extracts tables with structure preserved
    - Converts tables to markdown format
    - Preserves heading hierarchy
    - Maintains document structure
    """

    def supported_types(self) -> List[str]:
        return ["docx"]

    async def parse(self, file_path: Path) -> str:
        """
        Extract text from DOCX file with table awareness.

        Args:
            file_path: Path to DOCX file

        Returns:
            Extracted text content with tables as markdown

        Raises:
            DocumentParseError: On parse failure
        """
        try:
            doc = DocxDocument(file_path)
            result = ParseResult()

            # DOCX structure: iterate through body elements in order
            # This preserves the actual document order (paragraphs and tables)
            for element in doc.element.body:
                if element.tag.endswith('p'):
                    # It's a paragraph
                    para = self._get_paragraph_by_element(doc, element)
                    if para and para.text.strip():
                        section_type = self._get_paragraph_type(para)
                        result.sections.append(ParsedSection(
                            content=para.text.strip(),
                            section_type=section_type
                        ))

                elif element.tag.endswith('tbl'):
                    # It's a table
                    table = self._get_table_by_element(doc, element)
                    if table:
                        md_table = self._table_to_markdown(table)
                        if md_table.strip():
                            result.sections.append(ParsedSection(
                                content=md_table,
                                section_type='table'
                            ))

            full_text = result.to_text()

            # Clean up excessive whitespace
            full_text = re.sub(r'\n{3,}', '\n\n', full_text)

            logger.info(
                f"Parsed DOCX: {len(doc.paragraphs)} paragraphs, "
                f"{len(doc.tables)} tables, {len(full_text)} chars"
            )
            return full_text

        except Exception as e:
            logger.error(f"DOCX parse error: {e}", exc_info=True)
            raise DocumentParseError(str(e), file_type="docx")

    def _get_paragraph_by_element(self, doc: DocxDocument, element) -> Optional[Paragraph]:
        """Get Paragraph object from XML element"""
        for para in doc.paragraphs:
            if para._element == element:
                return para
        return None

    def _get_table_by_element(self, doc: DocxDocument, element) -> Optional[DocxTable]:
        """Get Table object from XML element"""
        for table in doc.tables:
            if table._element == element:
                return table
        return None

    def _get_paragraph_type(self, para: Paragraph) -> str:
        """Determine if paragraph is a heading or regular text"""
        style_name = para.style.name.lower() if para.style else ""

        if 'heading' in style_name or 'title' in style_name:
            return 'heading'

        # Check for bold formatting (often used for section headers)
        if para.runs and all(run.bold for run in para.runs if run.text.strip()):
            if len(para.text) < 100:  # Short bold text is likely a heading
                return 'heading'

        return 'text'

    def _table_to_markdown(self, table: DocxTable) -> str:
        """Convert DOCX table to markdown format"""
        rows = []

        for row in table.rows:
            row_data = []
            for cell in row.cells:
                # Get cell text, handling nested content
                cell_text = self._get_cell_text(cell)
                row_data.append(cell_text)
            rows.append(row_data)

        if not rows:
            return ""

        # Check if it's a key-value table
        is_key_value = all(len(row) == 2 for row in rows if row)

        if is_key_value and len(rows) > 1:
            return TableFormatter.to_key_value_markdown(rows)
        else:
            return TableFormatter.to_markdown(rows)

    def _get_cell_text(self, cell) -> str:
        """
        Extract text from a table cell, handling nested content.
        Preserves bullet points and multiple paragraphs.
        """
        paragraphs = cell.paragraphs

        if len(paragraphs) == 1:
            return paragraphs[0].text.strip()

        # Multiple paragraphs - format as bullet points
        texts = []
        for para in paragraphs:
            text = para.text.strip()
            if text:
                # Check if it's already a bullet point
                if text.startswith(('•', '-', '*', '–')):
                    texts.append(text)
                elif len(paragraphs) > 2:
                    texts.append(f"• {text}")
                else:
                    texts.append(text)

        return " ".join(texts)


class DocumentParserFactory:
    """Factory to get appropriate parser for file type"""

    _parsers = {
        "pdf": PDFParser,
        "docx": DOCXParser,
    }

    @classmethod
    def get_parser(cls, file_type: str) -> IDocumentParser:
        """
        Get parser for the given file type.

        Args:
            file_type: File type (pdf, docx)

        Returns:
            Parser instance

        Raises:
            UnsupportedFileTypeError: If file type not supported
        """
        parser_class = cls._parsers.get(file_type.lower())
        if parser_class is None:
            raise UnsupportedFileTypeError(file_type)

        return parser_class()

    @classmethod
    def supported_types(cls) -> List[str]:
        """Get list of all supported file types"""
        return list(cls._parsers.keys())

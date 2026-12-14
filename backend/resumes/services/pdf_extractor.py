
import pymupdf
from pathlib import Path


def extract_text_from_pdf(file_path):
    """Extract readable text from a PDF file."""
    try:
        extracted_text = []

        with pymupdf.open(file_path) as pdf:
            for page in pdf:
                extracted_text.append(page.get_text())

        text = "\n".join(extracted_text).strip()

        if not text:
            raise ValueError(
                "No readable text found in PDF. It may be scanned."
            )

        return text

    except ValueError:
        raise
    except Exception as error:
        raise ValueError(f"PDF extraction failed: {error}") from error


def extract_resume_text(file_path):
    """Extract text from PDF or DOCX resumes."""
    extension = Path(file_path).suffix.lower()

    if extension == ".pdf":
        return extract_text_from_pdf(file_path)

    elif extension == ".docx":
        from docx import Document

        document = Document(file_path)
        text = "\n".join(
            paragraph.text for paragraph in document.paragraphs
        ).strip()

        if not text:
            raise ValueError("No readable text found in DOCX.")

        return text

    else:
        raise ValueError("Only PDF and DOCX files are supported.")

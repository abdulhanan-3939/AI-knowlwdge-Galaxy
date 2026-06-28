"""
PDF Processing Service — Extract text from uploaded PDFs
"""
import os
import fitz  # PyMuPDF
from typing import Tuple


def extract_text_from_pdf(file_path: str) -> Tuple[str, int, int]:
    """
    Extract text from PDF file.
    Returns: (text, page_count, word_count)
    """
    doc = fitz.open(file_path)
    full_text = []
    page_count = len(doc)

    for page_num in range(page_count):
        page = doc[page_num]
        text = page.get_text("text")
        if text.strip():
            full_text.append(f"[Page {page_num + 1}]\n{text}")

    doc.close()

    combined_text = "\n\n".join(full_text)
    word_count = len(combined_text.split())

    return combined_text, page_count, word_count


def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list:
    """
    Split text into overlapping chunks for RAG.
    """
    words = text.split()
    chunks = []
    
    for i in range(0, len(words), chunk_size - overlap):
        chunk_words = words[i:i + chunk_size]
        chunk = ' '.join(chunk_words)
        if chunk.strip():
            chunks.append({
                'text': chunk,
                'start_word': i,
                'end_word': min(i + chunk_size, len(words))
            })
    
    return chunks


def save_uploaded_file(file_obj, upload_folder: str, user_id: str) -> str:
    """Save uploaded file and return path"""
    import uuid
    filename = f"{user_id}_{uuid.uuid4().hex}.pdf"
    file_path = os.path.join(upload_folder, filename)
    file_obj.save(file_path)
    return file_path

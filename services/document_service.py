from pathlib import Path

def extract(file):
    ext = Path(file.filename or '').suffix.lower()
    if ext == '.txt':
        try: text = file.read().decode('utf-8-sig')
        except UnicodeDecodeError: raise ValueError('Save the TXT file as UTF-8 and retry.')
    elif ext == '.pdf':
        from pypdf import PdfReader
        reader = PdfReader(file.stream)
        if reader.is_encrypted: raise ValueError('Encrypted PDFs are not supported.')
        pages = [p.extract_text() or '' for p in reader.pages]
        if not any(p.strip() for p in pages): raise ValueError('No readable text. Scanned PDFs require OCR.')
        text = '\n\n'.join(f'[Page {i+1}]\n{p}' for i,p in enumerate(pages))
    elif ext == '.docx':
        from docx import Document
        d = Document(file.stream)
        text = '\n'.join(p.text for p in d.paragraphs)+'\n'+'\n'.join(' | '.join(c.text for c in row.cells) for t in d.tables for row in t.rows)
    else: raise ValueError('Use TXT, PDF or DOCX.')
    if not text.strip(): raise ValueError('No readable text found.')
    return text

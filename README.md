# Stipulens — Intelligence with clarity

AI-assisted agreement analysis and general chat. Flask, Groq, optional Tavily.

## Windows setup
```powershell
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\venv\Scripts\python.exe app.py
```
Edit `.env` before starting: set GROQ_API_KEY, a supported GROQ_MODEL, and optionally TAVILY_API_KEY. Alternatively copy your existing local `.env` into this folder. Open http://127.0.0.1:5000.

Use Attach to upload PDF/DOCX/TXT or paste terms. Choose Decode agreement or attach for follow-up chat. Web search is opt-in (the verification and legal help shortcuts enable it visibly). Set country/currency in Research settings. History is in memory for the current tab; export or open a report before closing. PDF OCR is not supported. No fixed file size, page or document character cap is imposed by the app. Large documents are reviewed in overlapping chunks and consolidated; this may take time, consume API quota and omit details during summarization. Local memory and provider limits still apply. Open the Flask URL, not index.html directly. Search sends the question and region to Tavily, and document text and conversation context go to Groq. Remove sensitive details first.

Source cards represent retrieved search results, not independently authenticated sources. The model can assess snippets and identify uncertainty, but cannot guarantee truth, check every page directly, or certify legal validity. URL questions use search rather than direct page ingestion. Model availability and live API responses require local testing. The model is configurable; no untested model upgrade is assumed. Google Fonts is optional and has system fallbacks.

Performance update: Quick and Balanced use local cached lexical retrieval for targeted questions; Deep analysis and explicit full reviews scan all chunks. Quick can optionally use GROQ_QUICK_MODEL in .env; otherwise the existing model is retained. Retrieval can miss relevant clauses; use full review for exhaustive coverage. No fixed document upload cap. Responses are not streamed yet. Rate limits still apply.

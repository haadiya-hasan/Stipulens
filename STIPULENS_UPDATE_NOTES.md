# Stipulens update notes

This update modifies the existing Stipulens project rather than introducing a separate application.

## What changed

- Moved the question composer, suggested questions, analysis controls and chat history into a right-side workspace panel on desktop.
- Expanded the central answer area and improved assistant response readability.
- Kept the right panel usable as a mobile drawer.
- Replaced the general-purpose system prompt with a Stipulens-specific scope focused on agreements, terms, privacy, fees, subscriptions, cancellations and consumer rights.
- Made Quick mode use targeted local document retrieval and a shorter response budget.
- Made Balanced mode retrieve relevant clauses for targeted questions and process all sections for a full-review request.
- Made Deep Analysis process all supplied document sections, consolidate evidence and then produce the final review.
- Reduced the number of full-review chunks by using larger overlapping sections and one evidence-consolidation step.
- Added mode-specific processing text in the chat interface.

## Deploying

1. Back up your current project.
2. Copy the files from this archive over your existing project, preserving the folders.
3. Keep your own `.env` file; it is intentionally not included in this archive.
4. Test locally with `python -m flask --app app run --port 5003`.
5. If the local test works, commit and push the changes so Render can redeploy:

```powershell
git add app.py prompts/system.txt services/decoder.py templates/index.html static/css/style.css static/js/app.js .env.example STIPULENS_UPDATE_NOTES.md
git commit -m "Improve Stipulens workspace and analysis modes"
git push origin main
```

## Notes

- Quick mode is intended for targeted questions and does not claim to review every clause.
- Deep Analysis is inherently slower for large documents because it processes all document sections.
- Groq rate limits still apply. This update reduces unnecessary requests but cannot bypass provider quotas.
- Browser-based conversation history remains local to each browser/device, as in the supplied project.
- The `.env`, `.git`, virtual environment, and local SQLite database are excluded from this archive. Keep your own environment variables private.

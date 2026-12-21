Stipulens — Expand workspace on demand

This is a three-file patch for the existing project. Replace these files in your current Stipulens folder:
- templates/index.html
- static/css/style.css
- static/js/app.js

Default behaviour is unchanged: the composer stays at the bottom. After a conversation starts (or a saved conversation is restored), click “Expand workspace” in the header. On desktop, the answer area becomes wider on the left and the question composer/suggested questions move into a right-side panel. Click “Restore layout” to return to the original arrangement. On phones, the composer remains at the bottom for usability.

No backend, .env, requirements, dashboard, or database changes are needed.

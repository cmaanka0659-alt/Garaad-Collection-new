GARAAD COLLECTION - PHONE DESIGN + FUNCTION FIX

This package keeps the reference-style mobile layout and fixes a JavaScript startup error that prevented the member list and payment controls from loading.

Files to upload to the ROOT of the existing GitHub repository:
- index.html
- style.css
- app.js
- firestore.rules

IMPORTANT:
1. Extract this ZIP.
2. Upload/replace these four files in the ROOT of the existing repository (not inside a new folder).
3. Commit the changes.
4. Open the published website and refresh it. If an old version remains, close the tab and reopen the link.

Firebase project configuration and the configured Admin UID are retained in app.js.
The app displays the nine configured members even when their payment records are empty. Payment updates still require the configured Admin account and the Firestore rules.

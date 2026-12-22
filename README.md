# SpamShield

SpamShield is a Gmail-connected phishing email triage app with a React dashboard and a Flask backend. It combines a saved TF-IDF/Random Forest model, heuristic signals, and optional Gemini analysis.

> **Privacy:** SpamShield stores synced email bodies and metadata in its configured database. Conditional and user-requested Gemini analysis sends email content and metadata to Google’s Gemini API. Use only with accounts and messages you are authorized to process.

## Features present in the code

- Google OAuth sign-in and manual Inbox sync through Gmail API read-only access (up to 50 messages by default).
- Email body, sender, recipient, subject, date, links, attachment metadata, and analysis results are saved to the database.
- TF-IDF + Random Forest classification, heuristic checks, and Gemini analysis for selected cases or on demand.
- Dashboard, email search/filter, sender tags, email detail, and trend/heatmap views.
- SPF, DKIM, and DMARC status is read from the message’s `Authentication-Results` header; the app does not perform DNS checks.

## Model and data

`main-appfiles/backend/app/services/ml_model.py` trains a Random Forest with 100 trees on TF-IDF features (`max_features=5000`) from `main-appfiles/Phishing_Email.csv`. The training code uses an 80/20 train/test split with `random_state=42`. The checked-in `model_metadata.txt` reports 18,650 samples, accuracy 0.9574, precision 0.9445, recall 0.9465, and F1 0.9455 (training timestamp 2025-08-07). These are saved metadata values, not a fresh evaluation in this checkout. Dataset provenance/source is not documented in the repository.

## Screenshot

A detection-result screenshot has not been checked in. Add one here when available; avoid using real inbox content or personal data in a public screenshot.

## Stack and layout

- Frontend: React, JavaScript, Material UI, Axios, Recharts/Chart.js
- Backend: Python, Flask, SQLAlchemy, scikit-learn, Gmail API, Gemini API
- `main-appfiles/backend/app/routes/`: OAuth, email, and API routes
- `main-appfiles/backend/app/services/`: Gmail sync and detection services
- `main-appfiles/backend/app/models.py`: user, email, and sender-tag database models
- `main-appfiles/frontend/src/`: React pages, components, contexts, and API clients
- `main-appfiles/Phishing_Email.csv`: training data referenced by the training code

## Run locally

Requirements: Python 3.10+ and Node.js/npm. Configure a Google OAuth web client with the callback URL `http://localhost:5000/auth/authorize`; enable the Gmail API and configure the consent screen. Set the credentials and the callback origin in the backend environment. For local HTTP, keep `SESSION_COOKIE_SECURE=false`; set it to `true` behind HTTPS in deployment. Gemini is optional for the base ML/rules path.

```bash
cd main-appfiles/backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Create `main-appfiles/backend/.env` with: `SECRET_KEY` (random local value), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `FRONTEND_URL=http://localhost:3000`, and optionally `GEMINI_API_KEY`. `DATABASE_URI` is optional; the default is a local `spamshield.db`. Keep `.env` private.

```bash
python app.py
```

In another terminal: `cd main-appfiles/frontend`, run `npm install`, then `npm start`. Frontend API calls currently target the backend at `http://localhost:5000`.

## Limitations and privacy details

- Attachment contents are not scanned; only filename, MIME type, size, and presence are recorded.
- Authentication checks trust headers supplied with the email and do not independently verify SPF/DKIM/DMARC.
- Synced message bodies (plain text and HTML), message metadata, links, attachment metadata, and detection output persist in the configured database. OAuth access and refresh tokens are also stored in the user table. The default SQLite DB is local; a configured database may be remote.
- Gemini analysis sends email body text plus selected sender/subject/authentication/attachment metadata (and, for the manual AI endpoint, a formatted email including recipient and date). Review Google’s API terms and data handling before use.
- No hosted demo or demo video is currently documented. Gmail OAuth and Gemini require credentials; the UI has not been documented as publicly deployed.
- The checked-in SQLite databases and Python bytecode were removed from the working tree; local DBs should not be committed.

## Roadmap

- Add pytest coverage for email parsing, header interpretation, and Gmail API errors.
- Add attachment-content scanning with safe size/type limits, or clearly label metadata-only detection in the UI.
- Encrypt OAuth tokens at rest and add a user-controlled data deletion flow.
- Add a detection-result screenshot using synthetic or redacted email data and document dataset provenance.

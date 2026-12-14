# ResumeIQ (development build)

## First-time setup (macOS)
1. Open this folder in VS Code.
2. In the VS Code terminal, run `./start.sh`.
3. On first run, the script creates `backend/.env` and stops. Open it and replace the placeholder with your own Google AI Studio API key. Never share or commit this key.
4. Run `./start.sh` again. It installs dependencies, applies migrations, starts Django and the frontend, and opens the login page at `http://127.0.0.1:5500/index.html`.

Stop servers with Control+C. The backend is `http://127.0.0.1:8000`; Django admin is `http://127.0.0.1:8000/admin/`.

## Admin template permissions
Create your administrator account with `cd backend && source venv/bin/activate && python manage.py createsuperuser`. Sign in at `/admin/`. Only staff/superusers can create, publish, unpublish, edit or delete templates. Normal users can only see and download published templates.

## Features in this build
- Separate authenticated user accounts and per-user resume lists.
- PDF and DOCX text extraction; scanned/image-only PDFs need OCR and are not supported by this build.
- Gemini resume review with score, strengths, weaknesses, ATS feedback, suggestions and missing information; results save to Django Admin.
- Gemini career assistant for resume, interview, internship and career questions, including step-by-step Word/Excel/PowerPoint/Canva guidance.
- DOCX generation endpoint for editable resumes after the frontend collects and confirms candidate details.
- Published resume templates are public read/download; template management is staff-only.

## Important
- Do not upload sensitive identity documents. Resume text is sent to Google Gemini for analysis; remove unnecessary personal identifiers first.
- AI output can be inaccurate. Verify names, contact details, dates, skills, qualifications, metrics and every generated statement before using it.
- This is a local development project, not production-hardened. Configure HTTPS, secure secrets, file scanning, rate limits, backups and production settings before deployment.

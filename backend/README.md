# MindTrace Authentication API

Custom Express/Mongoose authentication API. It has no external identity provider dependency. Public registration creates a `student` or `parent` according to the selected account type; role and account status cannot be changed through profile APIs.

## Setup

1. Install Node.js 20.19 or newer and MongoDB Atlas credentials (or a local MongoDB instance).
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, two independent random JWT secrets (at least 32 characters), `FRONTEND_URL`, and email settings.
3. Install dependencies and start the API:

```sh
cd backend
npm install
npm run dev
```

The API listens on port 5000 by default. `.env` is ignored by Git. For EmailJS, create an email service and two templates, then set `EMAILJS_SERVICE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`, `EMAILJS_VERIFICATION_TEMPLATE_ID`, and `EMAILJS_PASSWORD_RESET_TEMPLATE_ID`. Both templates use `{{to_email}}`, `{{user_name}}`, `{{otp}}`, and `{{expiry}}`. Verification and password reset codes are six digits and expire after 10 minutes. In EmailJS account security settings, allow server-side API access. Keep the private key in the backend `.env`; do not add it to Vite variables. Resend remains supported with `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, and `EMAIL_FROM`. Production requires one configured provider, HTTPS, and independent generated JWT secrets.

The Vite server proxies `/api` and `/api-docs` to port 5000. Start the frontend with `cd frontend && npm run dev`.

## Security model

- Passwords are hashed with bcrypt (cost 12); passwords and raw reset/verification tokens are never stored.
- Access and refresh JWTs are short lived (15 minutes and 7 days by default) and use separate secrets.
- Access and refresh tokens are HttpOnly cookies. Refresh values are SHA-256 hashed in the session collection and rotate on every refresh. Reuse revokes all sessions for the account.
- Unsafe methods require a double-submit CSRF token: call `GET /api/v1/auth/csrf`, then send the returned token in `X-CSRF-Token` with the cookie.
- CORS permits only origins listed in `FRONTEND_URL`. Set one origin or a comma-separated list (for example, `https://your-frontend.onrender.com,http://localhost:5173`) when testing a local frontend against the deployed API. Use `COOKIE_SAME_SITE=none` for cross-site local browser requests; production cookies remain `Secure`. Render production uses one trusted proxy hop by default; local development trusts zero. Override with `TRUST_PROXY_HOPS=0` or `1` only when the deployment topology requires it.
- Public registration supports independent `student` and `parent` accounts, selected at signup and verified by email. The `User` model also supports `teacher`, `school_admin`, and `platform_admin`; those elevated roles require trusted operator provisioning. Profile updates reject role/status fields.
- The shared `/auth/login` endpoint accepts student and parent accounts and routes the frontend from the role stored in MongoDB. `/auth/parent/login` remains available as a parent-only endpoint, and administrator sign-in stays separate. Admin accounts are provisioned with `npm run provision:admin` using `ADMIN_ACCOUNT_EMAIL` and `ADMIN_ACCOUNT_PASSWORD` from the ignored backend `.env`; trusted admin roles are marked verified during provisioning and do not use the email OTP gate.
- Password reset replies do not reveal whether an email exists. Login, registration, recovery, and email verification have rate limits.
- Email verification and password reset codes expire after 10 minutes and are single use.

## Role scope

- **Student:** choose class, board, target exam, and date; capture or manually log mistakes; review the daily spaced-repetition queue; view chapter mastery, analytics, and the seven-day pre-exam rescue plan. Profile completion is optional after login.
- **Parent:** view only consent-linked children, their academic progress, exam information, consent history, and weekly progress reports. Parent routes cannot modify student records.
- **Admin:** use the separate platform console to manage accounts, syllabus taxonomy, curated questions, operator-maintained subscription records, AI limits, and platform analytics. Account-role changes are restricted to platform admins.
- Handwritten answer evaluation and marking rubrics remain BRD 2 and are not enabled. Subscription records are manually maintained; payment-provider integration is not configured.

The `/login`, `/parent/login`, and `/admin/login` routes enforce their account roles. Public signup supports student and parent accounts; admin roles require trusted provisioning.

For separate frontend/backend origins, keep both origins HTTPS and under the same site where possible. If deployment requires cross-site cookies, explicitly configure secure `SameSite=None` cookies and review the CSRF/CORS deployment setup before launch.

## Endpoints

`GET /api/v1/health` reports API/database readiness. Swagger UI is at `/api-docs` and its OpenAPI document is at `/api-docs/openapi.json`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/v1/auth/csrf` | Issue CSRF cookie/token |
| POST | `/api/v1/auth/register` | Create student or parent account and send verification email |
| POST | `/api/v1/auth/login` | Sign in with email/password |
| POST | `/api/v1/auth/parent/login` | Parent role sign in |
| POST | `/api/v1/auth/admin/login` | School/platform admin role sign in |
| POST | `/api/v1/auth/refresh` | Rotate refresh token |
| POST | `/api/v1/auth/logout` | Revoke current session |
| POST | `/api/v1/auth/logout-all` | Revoke all sessions |
| POST | `/api/v1/auth/verify-email` | Verify an email with its six-digit code |
| POST | `/api/v1/auth/resend-verification` | Resend verification email |
| POST | `/api/v1/auth/forgot-password` | Request reset email |
| POST | `/api/v1/auth/reset-password` | Set password with email and six-digit reset code |
| POST | `/api/v1/auth/change-password` | Change password while signed in |
| GET | `/api/v1/auth/sessions` | List active sessions |
| DELETE | `/api/v1/auth/sessions/:sessionId` | Revoke an owned session |
| GET | `/api/v1/users/me` | Read current safe profile |
| PATCH | `/api/v1/users/me` | Update allowed profile/academic fields |

### Example requests

First obtain the CSRF token and retain the cookies:

```sh
curl -i -c cookies.txt http://localhost:5000/api/v1/auth/csrf
```

Register, replacing `CSRF_TOKEN` with the returned token:

```sh
curl -i -b cookies.txt -c cookies.txt \
  -H 'Content-Type: application/json' -H 'X-CSRF-Token: CSRF_TOKEN' \
  -d '{"name":"Asha Rao","email":"asha@example.edu","password":"StudyReady2026"}' \
  http://localhost:5000/api/v1/auth/register
```

The development email transport prints verification/reset codes to the backend console. Enter the verification code in the app, then sign in with `{"email":"asha@example.edu","password":"StudyReady2026"}`. On success, the API sets HttpOnly `mt_access` and `mt_refresh` cookies and returns only a safe user object.

## Tests

```sh
npm test
```

The integration suite starts an ephemeral MongoDB with `mongodb-memory-server` and checks registration/validation, role escalation, verification and resend, login, cookie security, profile protection, CSRF, refresh rotation and reuse detection, session management, logout, password reset/change, expiry, authorization, and rate limiting.

## Role-based learning API

All routes below use the existing access cookie and CSRF protection for unsafe methods. Student routes require the `student` role; parent routes require `parent`; admin routes require `school_admin` or `platform_admin`. JSON list routes accept `page` and `limit` (maximum 100).

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET/PATCH | `/api/v1/students/profile` | Read or update class, board, target exams, and exam date |
| GET | `/api/v1/students/syllabus?classLevel=12&board=CBSE` | Browse structured active syllabus |
| GET | `/api/v1/students/questions?subject=Physics&chapter=Optics&marks=3` | Browse curated questions without answer keys |
| GET/POST | `/api/v1/students/mistakes` | List or save an owned mistake with its official syllabus chapter, question, student answer, explanation, category, and optional image |
| POST | `/api/v1/students/mistakes/analyze` | Send `imageBase64`, optional `localOcr: {text, confidence, fallbackReason}`, or `questionText`, plus optional student answer and language. Good local OCR goes to Groq first; incomplete/low-confidence OCR or Groq failure invokes Gemini Vision with the original image. |
| GET | `/api/v1/students/mistakes/ai-usage` | Read today's image scan count and remaining scans (five per student per UTC day) |
| PATCH/DELETE | `/api/v1/students/mistakes/:id` | Update or remove an owned mistake |
| GET | `/api/v1/students/revision/today` | Get up to five due mistakes |
| POST | `/api/v1/students/revision/:id/attempts` | Body: `{"answer":"...","correct":true}` |
| GET | `/api/v1/students/progress` | Chapter mastery, recurring categories, and upcoming exams |
| GET | `/api/v1/students/plans/rescue` | Seven-day plan based on the nearest exam date |
| GET/POST | `/api/v1/students/exams` | List or add exam dates |
| PATCH/DELETE | `/api/v1/students/exams/:id` | Update or remove an owned exam |
| GET/POST/PATCH | `/api/v1/students/study-plan` | Read and manage personal study blocks |
| GET/POST | `/api/v1/students/consents` | Read consent history or grant/revoke parent access |
| GET | `/api/v1/parents/children` | List active, consent-linked children |
| GET | `/api/v1/parents/consents` | Read consent records for this parent only |
| POST | `/api/v1/parents/link-requests` | Body: `{"studentEmail":"student@example.edu"}`; student approval is required |
| GET | `/api/v1/parents/children/:studentId/progress` | View consent-scoped progress |
| GET | `/api/v1/parents/children/:studentId/reports/weekly` | Generate a seven-day progress report |
| GET | `/api/v1/admin/users` | Paginated/filterable user management |
| PATCH | `/api/v1/admin/users/:id/status` | Body: `{"accountStatus":"active|suspended|disabled"}` |
| PATCH | `/api/v1/admin/users/:id/role` | Assign non-privileged roles; only platform admins may do so |
| GET | `/api/v1/admin/students` and `/parents` | Role-filtered student and parent directories |
| GET/POST/PATCH/DELETE | `/api/v1/admin/syllabus` | Manage class, board, subject, and chapter records |
| GET/POST/PATCH/DELETE | `/api/v1/admin/questions` | Manage curated question bank |
| GET | `/api/v1/admin/exams` | View exam dates associated with student accounts |
| GET/POST/PATCH/DELETE | `/api/v1/admin/subscriptions` | Manage operator-maintained subscription records |
| GET | `/api/v1/admin/usage` | Platform user counts and daily AI usage |
| PATCH | `/api/v1/admin/usage/limits` | Body: `{"dailyAiLimit":20}`; persist and enforce the per-student daily Gemini limit |

For Vercel or another static host, set the project root to `frontend`, use `npm run build`, and output `dist`. Set `VITE_API_BASE_URL=https://<your-backend-host>/api/v1` in the frontend host environment. The Vite variable is public and must never contain an AI key. `frontend/vercel.json` provides SPA route rewrites for Vercel.

Deploy `backend` as a persistent Node.js service (Node 20.19+), not as the static frontend. Set `NODE_ENV=production`, `MONGODB_URI`, independent JWT secrets, `FRONTEND_URL` to the allowed frontend origin or comma-separated origins, `BACKEND_URL`, an email provider, and `GEMINI_API_KEY` in the backend host's secret environment settings. For local frontend testing with a remote API, include `http://localhost:5173` in `FRONTEND_URL` and set `COOKIE_SAME_SITE=none`. Production startup fails if Gemini is not configured. `GROQ_API_KEY` is also required for the primary path after a successful OCR read; missing or failed Groq automatically uses Gemini Vision. `GEMINI_MODEL` defaults to `gemini-3.8-flash`; `GROQ_MODEL` defaults to `openai/gpt-oss-120b`.

Image OCR runs in the browser with Tesseract.js 7.0.0, English `eng` LSTM data, gzip, and browser cache. The worker and WASM core use pinned jsDelivr URLs, and English language data uses the Tesseract data host. These are versioned public asset URLs rather than local filesystem paths. If any OCR asset cannot load, initialization times out, extraction is short/low-confidence, or Groq cannot complete the analysis, the frontend sends the original image to the backend for one Gemini Vision request. An incorrect answer remains a valid `Incorrect` result and does not itself trigger fallback. The worker is terminated after each OCR job. The response logs the selected tier, elapsed milliseconds, and fallback reason without logging image or answer contents. Gemini fallback scans are capped at five per student per UTC day.

Use same-site custom domains such as `app.example.com` and `api.example.com` when possible; keep `COOKIE_SAME_SITE=lax` and optionally set `COOKIE_DOMAIN=.example.com`. If the frontend and backend truly need cross-site cookies, set `COOKIE_SAME_SITE=none` (production sets `Secure`), though browser third-party-cookie restrictions can still block them. The backend CORS origin must exactly match the deployed frontend URL. Confirm `GET https://<backend>/api/v1/health` succeeds, then test login, upload, result save, and the mistake detail page from the deployed Vercel origin. A deployment-specific end-to-end check requires the actual frontend/backend URLs and a real account/image; local builds cannot verify host environment settings or CDN/network policy.

Chapter matching uses only active records in the existing `Syllabus` collection filtered to the student's class and board. AI-suggested IDs are validated and mapped to canonical subject/chapter values; students can correct the mapping. Confirmed extraction and solution fields are stored on the existing MongoDB mistake record and appear in the notebook and revision queue.

Parent access starts with a parent link request. The student then records consent using `POST /api/v1/students/consents` with `{"parentId":"<parent ObjectId>","granted":true}`. Revoking consent deactivates the relationship and blocks parent progress and report routes. Students cannot read another student's mistakes or question answer keys.

The same role APIs are also mounted at `/api/student`, `/api/parent`, and `/api/admin` for integrations that use the shorter prefixes; `/api/v1` remains the documented frontend base.

The handwritten-answer rubric evaluator and marking-scheme management from BRD 2 are not included because the current project scope identifies BRD 1 as the selected MVP.

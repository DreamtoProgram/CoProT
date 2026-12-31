# CoProT Frontend (Pure HTML, CSS & JavaScript)

Zero-build, multi-page frontend for **CoProT (Coding Problem Tracker)** using a pure-black editorial theme, transparent aligned navbar, and kinetic pill buttons.

## Folder Structure (What Is Where)

```text
frontend/
├── index.html          # Landing page (hero + 4-scene flat-vector journey animation)
├── login.html          # Sign in page (POST /users/login)
├── register.html       # Create account page (POST /users/register)
├── dashboard.html      # Protected ledger (KPIs, search/filters, Add/Edit/Delete modals)
├── profile.html        # Protected settings (update username/email, change password, sign out)
├── css/
│   ├── theme.css       # Pure-black & light color tokens, fonts, reset & dot-matrix glow
│   ├── layout.css      # Transparent aligned navbar, hero split, container & footer
│   ├── components.css  # Magnetic origin-circle buttons, text roll, badges & toast
│   ├── journey.css     # Borderless 4-scene hero SVG animation stage
│   ├── auth.css        # Centered auth cards, inputs, eye toggles & inline alerts
│   ├── dashboard.css   # KPI strip, filter toolbar, ledger table, expandable notes & modals
│   └── profile.css     # Profile avatar header, 2-column settings grid & session strip
├── js/
│   ├── api.js          # Shared fetch client (http://localhost:8000), JWT storage & auth guards
│   ├── main.js         # Shared theme toggle, toast helper & magnetic button physics
│   ├── journey.js      # 4-scene flat-vector animation timeline engine (landing page)
│   ├── auth.js         # Login & register validation, password toggles & redirects
│   ├── dashboard.js    # Problem CRUD, live KPIs, search/filter & delete confirmation
│   └── profile.js      # Profile update, password change & sign-out handlers
└── README.md           # This file
```

## How to Run Locally

1. **Start the MySQL database** using [Backend/database/schema.sql](../Backend/database/schema.sql) and ensure `.env` is configured.
2. **Start the FastAPI backend** (from project root):
   ```powershell
   .venv\Scripts\uvicorn Backend.main:app --reload
   ```
   API runs at `http://localhost:8000`.
3. **Serve the frontend** on port `5173` (matches `CORS_ORIGINS` in `Backend/config.py`):
   ```powershell
   cd frontend
   python -m http.server 5173
   ```
   Open `http://localhost:5173`.

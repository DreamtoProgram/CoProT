<div align="center">

  <img src="./frontend/assets/logo.png" alt="CoProT Logo" width="84" />

  <h1>CoProT — Coding Problem Tracker</h1>

  <p>
    <strong>Track. Understand. Improve.</strong>
  </p>

  <p>
    A full-stack, multi-user web app that turns scattered coding practice across<br />
    LeetCode, Codeforces, GFG, AtCoder, and beyond into one calm, searchable pattern ledger.
  </p>

  <p>
    <a href="https://coprot.vercel.app"><strong>🌐 Live App</strong></a> •
    <a href="https://coprot-api.onrender.com/docs"><strong>📘 API Docs</strong></a> •
    <a href="https://coprot-api.onrender.com/health"><strong>🟢 Health Check</strong></a> •
    <a href="./coprot-workflow.png"><strong>🗺️ Architecture Diagram</strong></a>
  </p>

  <br />

  <img src="https://img.shields.io/badge/Status-Live%20in%20Production-10b981?style=for-the-badge" alt="Live in Production" />
  <img src="https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20Vanilla%20JS-4f46e5?style=for-the-badge" alt="Frontend" />
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Database-TiDB%20Cloud%20%2F%20MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
  <img src="https://img.shields.io/badge/Auth-JWT%20%2B%20Argon2-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT and Argon2" />

  <br /><br />

  <p>
    <a href="#-about">About</a> •
    <a href="#-features">Features</a> •
    <a href="#-architecture--workflow">Architecture</a> •
    <a href="#-tech-stack">Tech Stack</a> •
    <a href="#-api-reference">API</a> •
    <a href="#-local-setup">Local Setup</a> •
    <a href="#-deployment">Deployment</a> •
    <a href="#-roadmap">Roadmap</a>
  </p>

</div>

---

## 🧠 About

**CoProT (Coding Problem Tracker)** helps developers track not just *which* problems they solved, but *why* they struggled and *which universal pattern* cracked them.

Every logged problem captures:
- **Problem name**, **platform**, **topic**, and **difficulty**
- **Attempts** taken and **solved date**
- **Universal pattern** flag & pattern name (e.g., *sliding window*, *two pointer*, *turn-based cycling*)
- Personal **notes / takeaways** for revision

Designed as a **strictly isolated multi-user app**, each developer has a private workspace backed by JWT authentication and `user_id`-scoped SQL queries.

> **The goal:** stop re-learning the same trick twice by turning practice logs into structured, searchable analytics.

---

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### 🖥️ Frontend & App-Like UI
- Pure **HTML, CSS, and vanilla JS** (zero build step)
- Unified desktop app-shell (`1360px`) across all 5 pages
- **Pure-black default dark mode** + **Light mode toggle**
- Consistent **`Consolas`** typography & Indigo/Teal 2-tone palette
- Custom transparent brand logo & favicon across themes
- 4-scene animated flat-vector SVG landing reel (`index.html`)
- Random italic developer **motivational quote** on each sign-in
- Built-in **6-step interactive spotlight tour** (`?` button)

</td>
<td width="50%" valign="top">

### 📊 Live SVG Analytics (5 Charts)
- **Difficulty Split** donut chart (Easy / Medium / Hard)
- **Avg Tries by Pattern** horizontal bar chart
- **By Platform** distribution chart
- **12-Week Consistency Heatmap**
- **Performance Score (0–100)** vs. last 7 days + 7-day trend sparkline
- Interactive hover tooltips & click-to-filter support
- **4 KPI Tiles:** Solved, Patterns, Avg Tries, Focus Next

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🔎 Smart DSA Search
- Case-insensitive backend search via `GET /problems/search?q=`
- Separator normalization (`linked-list` == `linked list`)
- Singular / plural stemming (`strings` ↔ `string`)
- Word-boundary matching for short terms (`dp`, `ll`, `bs`)
- **17 DSA synonym groups & aliases** (e.g., searching *linked list* also matches *circular*, *doubly*, *floyd*, *cycle*)
- Relevance-ranked results with 200ms debounced topbar input

</td>
<td width="50%" valign="top">

### 🔐 Security & Multi-User Backend
- **Argon2** password hashing (`pwdlib` + `argon2-cffi`)
- **HS256 JWT** access tokens with configurable expiry
- `HTTPBearer` protected routes & automatic `401` token cleanup
- **Strict isolation:** every query filters by `WHERE user_id = %s`
- Ownership validation before updates & `ON DELETE CASCADE`
- Pydantic request/response validation & parameterized SQL (`%s`)
- Environment-based secrets & configurable CORS allowlist

</td>
</tr>
</table>

---

## 🗺️ Architecture & Workflow

![CoProT Architecture & Data Workflow](./coprot-workflow.png)

> Interactive HTML source: [`docs/workflow-diagram.html`](./docs/workflow-diagram.html) (4K Light Mode poster, kept synced with code changes).

### End-to-End Request Flow
1. **Landing (`index.html`):** Plays the 4-scene animated journey reel (*Grind → Stuck → Log → Master*).
2. **Register (`register.html`):** Validates input → hashes password with Argon2 → inserts row into `users`.
3. **Sign In (`login.html`):** Verifies credentials → returns HS256 JWT stored in `localStorage` (`coprot-access-token`).
4. **Dashboard Load (`dashboard.html`):** Fetches `GET /users/me` and `GET /problems/` using `Authorization: Bearer <JWT>`.
5. **Smart Search:** Debounced topbar input queries `GET /problems/search?q=` and displays relevance-ranked matches.
6. **CRUD Sync:** Add, edit, and delete modals execute `POST` / `PUT` / `DELETE` against MySQL/TiDB with rollback on error.
7. **Live Analytics:** Updates KPI tiles, all 5 SVG charts, 7-day Performance Score, and the spotlight tour in real time.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Pure HTML5, CSS3 (7 modular stylesheets), Vanilla JavaScript (8 modules) |
| **Backend** | Python 3.x, FastAPI `0.141+`, Uvicorn, Pydantic v2 (`email-validator`) |
| **Database** | MySQL-compatible **TiDB Cloud Serverless** (TLS/SSL on port `4000`) / local MySQL 8.0+ via PyMySQL |
| **Security** | Argon2 (`pwdlib` / `argon2-cffi`), PyJWT (`HS256`), HTTP Bearer, CORS allowlist |
| **Hosting** | **Vercel** (`frontend/`), **Render** (FastAPI API), **TiDB Cloud** (Serverless DB) |

---

## 📂 Project Structure

```text
CoProT/
├── Backend/
│   ├── database/
│   │   ├── connection.py         # PyMySQL connection manager (supports DB_PORT & DB_SSL)
│   │   └── schema.sql            # MySQL schema (users & problems tables)
│   ├── routes/
│   │   ├── users.py              # Register, login, profile & password routes
│   │   └── problems.py           # CRUD + smart search routes (/search before /{id})
│   ├── schemas/
│   │   ├── user.py               # Pydantic models for users & auth tokens
│   │   └── problem.py            # Pydantic models for create/update/response
│   ├── utils/
│   │   ├── auth.py               # HTTPBearer JWT guard (get_current_user)
│   │   ├── security.py           # Argon2 hashing & JWT token creation
│   │   └── search.py             # Smart DSA synonym & relevance search engine
│   ├── config.py                 # .env loader (DB, SSL, JWT, CORS)
│   └── main.py                   # FastAPI app, CORS middleware, /, /health
├── frontend/
│   ├── assets/
│   │   ├── logo.png              # Transparent brand logo (512×512)
│   │   └── favicon.png           # Transparent favicon (64×64)
│   ├── css/                      # theme, layout, components, journey, auth, dashboard, profile
│   ├── js/                       # api, main, journey, auth, dashboard, charts, tour, profile
│   ├── index.html                # Public landing page
│   ├── register.html             # Account registration
│   ├── login.html                # Sign-in page
│   ├── dashboard.html            # Protected workspace, search & 5 analytics charts
│   ├── profile.html              # Account details, password change & sign out
│   └── README.md                 # Frontend-specific notes
├── docs/
│   └── workflow-diagram.html     # Source for the 4K HD workflow diagram
├── coprot-workflow.png           # Rendered 4K HD Light Mode architecture poster
├── .env.example                  # Environment variables template (safe placeholders)
├── .gitignore                    # Ignores .env, .venv/, __pycache__/
├── AGENTS.md                     # Workspace rules & conventions
├── requirements.txt              # Pinned Python dependencies
└── readme.md                     # Project documentation
```

---

## 🔌 API Reference

Base URL (Production): `https://coprot-api.onrender.com`  
Interactive Swagger UI: `https://coprot-api.onrender.com/docs`

### System
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/` | Public | Welcome message |
| `GET` | `/health` | Public | Health check (`{"status": "ok"}`) |

### Users (`/users`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/users/register` | Public | Create account (validates email & hashes password with Argon2) |
| `POST` | `/users/login` | Public | Authenticate & return `HS256` JWT Bearer token |
| `GET` | `/users/me` | Bearer | Get current authenticated user profile |
| `PUT` | `/users/me/profile` | Bearer | Update username and/or email |
| `PUT` | `/users/me/password` | Bearer | Change password after verifying current password |

### Problems (`/problems`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/problems/` | Bearer | Create a new problem entry |
| `GET` | `/problems/` | Bearer | List all problems for the logged-in user (`200 []` if empty) |
| `GET` | `/problems/search?q=` | Bearer | Smart DSA search (relevance-ranked)* |
| `GET` | `/problems/{problem_id}` | Bearer | Fetch a single problem owned by the user |
| `PUT` | `/problems/{problem_id}` | Bearer | Update any of the 9 editable fields (ownership verified) |
| `DELETE` | `/problems/{problem_id}` | Bearer | Delete a problem owned by the user |

> \*`GET /problems/search` is intentionally registered **before** `GET /problems/{problem_id}` so FastAPI does not treat `"search"` as a `problem_id`.

---

## 🗄️ Database Schema

Defined in [`Backend/database/schema.sql`](./Backend/database/schema.sql):

### `users`
| Column | Type | Notes |
| :--- | :--- | :--- |
| `user_id` | `INT AUTO_INCREMENT` | Primary Key |
| `username` | `VARCHAR(100)` | Not Null |
| `email` | `VARCHAR(255)` | Unique, Not Null |
| `password_hash` | `VARCHAR(255)` | Argon2 hash |
| `created_at` | `TIMESTAMP` | Default `CURRENT_TIMESTAMP` |

### `problems`
| Column | Type | Notes |
| :--- | :--- | :--- |
| `problem_id` | `INT AUTO_INCREMENT` | Primary Key |
| `user_id` | `INT` | Foreign Key → `users(user_id)` `ON DELETE CASCADE` |
| `problem_name` | `VARCHAR(300)` | Not Null |
| `platform` | `VARCHAR(50)` | e.g., LeetCode, Codeforces, GFG |
| `topic` | `VARCHAR(100)` | e.g., Linked List, DP, Graphs |
| `difficulty` | `VARCHAR(20)` | Easy / Medium / Hard |
| `attempts` | `INT` | Default `1` |
| `has_universal_pattern` | `BOOLEAN` | Default `FALSE` |
| `pattern_name` | `VARCHAR(100)` | Nullable |
| `notes` | `TEXT` | Nullable |
| `solved_date` | `DATE` | Nullable |
| `created_at` | `TIMESTAMP` | Default `CURRENT_TIMESTAMP` |

---

## ⚙️ Environment Variables

Copy [`.env.example`](./.env.example) to `.env` for local development (never commit `.env`):

| Variable | Example / Default | Purpose |
| :--- | :--- | :--- |
| `DB_HOST` | `localhost` | MySQL / TiDB host |
| `DB_PORT` | `3306` (`4000` for TiDB) | Database port |
| `DB_USER` | `root` | Database username |
| `DB_PASSWORD` | `your_password` | Database password |
| `DB_DATABASE` | `coprot` | Database name |
| `DB_SSL` | `false` (`true` for TiDB Cloud) | Enables TLS/SSL connection |
| `DB_SSL_CA` | *(optional)* | Custom CA certificate path if required |
| `JWT_SECRET` | *(64-char hex)* | Generate via `python -c "import secrets; print(secrets.token_hex(32))"` |
| `JWT_EXPIRATION_MINUTES` | `60` | Access token lifetime |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed origins (no trailing `/`) |

---

## 🚀 Local Setup

### Prerequisites
- Python 3.10+
- MySQL 8.0+ (local or cloud such as TiDB Cloud Serverless)

### 1. Clone & install backend dependencies
```bash
git clone https://github.com/DreamtoProgram/CoProT.git
cd CoProT

python -m venv .venv
# Windows (PowerShell): .venv\Scripts\Activate.ps1
# Windows (Git Bash):   source .venv/Scripts/activate
# macOS/Linux:          source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure environment & database
```bash
cp .env.example .env
# Edit .env with your MySQL credentials and a random JWT_SECRET
```

Run [`Backend/database/schema.sql`](./Backend/database/schema.sql) in MySQL Workbench / CLI (or your cloud SQL editor) to create the `coprot` database, `users`, and `problems` tables.

### 3. Start the FastAPI backend
```bash
uvicorn Backend.main:app --reload --port 8000
```
- API root: `http://localhost:8000`
- Health check: `http://localhost:8000/health`
- Swagger UI: `http://localhost:8000/docs`

### 4. Serve the frontend
Open a second terminal:
```bash
cd frontend
python -m http.server 5173
```
Open **`http://localhost:5173`** in your browser.

> **Tip:** Always open via `http://localhost:5173`, **not** double-clicking `index.html` (`file://`), otherwise browser CORS blocks API requests. `frontend/js/api.js` automatically switches between `http://localhost:8000` locally and `https://coprot-api.onrender.com` in production.

---

## ☁️ Deployment

CoProT is deployed across three free-tier services:

1. **Database — TiDB Cloud Serverless**
   - MySQL-compatible cluster running `Backend/database/schema.sql`
   - Requires `DB_PORT=4000` and `DB_SSL=true`
2. **Backend — Render (Web Service)**
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn Backend.main:app --host 0.0.0.0 --port $PORT`
   - Health check path: `/health`
   - Env vars: all variables from `.env.example`, with `CORS_ORIGINS=https://coprot.vercel.app` (no trailing slash)
   - Live API: `https://coprot-api.onrender.com`
3. **Frontend — Vercel (Static)**
   - Root Directory: `frontend`
   - Framework Preset: **Other** (zero build step)
   - Live App: `https://coprot.vercel.app`

> **Render Free Tier Note:** Render spins down idle free services after ~15 minutes. The first request after sleep may take 30–60 seconds; optionally ping `https://coprot-api.onrender.com/health` every 10–14 minutes using UptimeRobot or cron-job.org to keep it warm.

---

## 🛡️ Security Practices

- Passwords hashed with **Argon2** (never stored in plaintext)
- Generic `"Invalid email or password"` error on login (prevents user enumeration)
- Signed **HS256 JWT** tokens with expiration & automatic `401` sign-out on the client
- **Parameterized SQL (`%s`)** everywhere to prevent SQL injection
- Strict per-user `WHERE user_id = %s` scoping across all problem queries
- Real `.env` excluded via `.gitignore` (only `.env.example` is tracked)
- `CORS_ORIGINS` strictly restricted to trusted frontend URLs

---

## 🔮 Roadmap

- [ ] **Spaced Repetition / "Revise Today" Queue** — automatically surface problems that took `3+` attempts
- [ ] **Problem Link Auto-Fill / Platform Sync** — fetch metadata or submissions from Codeforces / LeetCode
- [ ] **CSV / JSON Export & Import** — one-click personal backup
- [ ] **Custom Domain** — connect a branded domain to Vercel
- [ ] **Cold-Start UX Polish** — friendly *"Waking up server..."* indicator on initial Render wake-up

---

## 👨‍💻 Author

Built with ❤️ by **[DreamtoProgram](https://github.com/DreamtoProgram)**

<p align="center">
  <sub><strong>CoProT</strong> · Track. Understand. Improve.</sub>
</p>

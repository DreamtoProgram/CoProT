# CoProT Workspace Rules

## Keep the Workflow Diagram Up to Date

Whenever you update **any** file in this project, check whether the change affects anything shown in the designed workflow (`docs/workflow-diagram.html`). This includes (but is not limited to):

- Frontend pages (`frontend/*.html`), core JS modules (`frontend/js/*.js`), or shared client storage/auth flows
- Brand/design-system updates represented in the diagram (`frontend/css/*.css`, `frontend/assets/*`) — e.g., chart additions/removals, font/palette shifts, logo/favicon replacements
- Backend routes (`Backend/routes/*.py`), schemas (`Backend/schemas/*.py`), security/search utilities (`Backend/utils/*.py`), or entry/config (`Backend/main.py`, `Backend/config.py`)
- MySQL database tables or columns (`Backend/database/schema.sql`, `Backend/database/connection.py`)

**If the change is relevant to the workflow, always update it in the same turn:**

1. Edit `docs/workflow-diagram.html` (Light Mode, easy-to-read high-contrast palette matching the live code) — update affected nodes, endpoints, arrows, counts, and the footer status note.
2. Re-render `coprot-workflow.png` at the repository root in 4K HD (`2400×1480` at `2×` scale):
   ```powershell
   $edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
   $tmp = Join-Path $env:TEMP "coprot-edge-render"
   Start-Process -FilePath $edge -ArgumentList @("--headless=new", "--disable-gpu", "--user-data-dir=$tmp", "--hide-scrollbars", "--force-device-scale-factor=2", "--window-size=2400,1480", "--screenshot=c:\Users\offic\Desktop\CoProT\coprot-workflow.png", "file:///c:/Users/offic/Desktop/CoProT/docs/workflow-diagram.html") -Wait -NoNewWindow
   ```
3. Verify that `coprot-workflow.png` exists and its modified timestamp/size updated (and inspect visually if boxes or arrows were moved).
4. Skip this update **only** when the edited file has no impact on the workflow diagram (e.g., typo fixes, comments, or spacing tweaks).

## Project Conventions

- Keep the frontend pure **HTML, CSS, and vanilla JavaScript** inside `frontend/` (no build tools unless requested).
- Keep UI styling consistent with the existing `Consolas` font, pure-black default dark mode (plus light mode toggle), Indigo/Teal 2-tone palette, and unified `.app-shell` layout.
- Keep `GET /problems/search` registered **before** `GET /problems/{problem_id}` in `Backend/routes/problems.py`.

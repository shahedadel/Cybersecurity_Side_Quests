# Dictionary Attack Authentication Simulator

Interactive web simulation that demonstrates manual authentication attempts and an automated dictionary attack against a small credential set.

## What It Shows

- Manual login attempts with success/failure status updates
- Automated dictionary attack replay with live per-attempt logging
- Configurable defense controls:
  - lockout on/off
  - lockout threshold
  - base delay per attempt
- Real-time metrics:
  - attempts
  - duration
  - attempts/second
  - last outcome
- Post-attack report with recommendations based on the run result

## Project Structure

- `index.html` - application layout and UI controls
- `styles/main.css` - page styling and visual effects
- `scripts/app.js` - UI wiring, event handlers, metrics, and reports
- `scripts/attack.js` - dictionary attack execution loop
- `scripts/auth.js` - credential validation logic
- `scripts/defenses.js` - lockout and progressive delay behavior
- `scripts/utils.js` - logging utilities and helpers
- `data/passwords.js` - username/password dictionaries used by the simulation

## Default Test Accounts

Defined in `scripts/auth.js`:

- `admin : admin123`
- `analyst : analyst42`
- `sre : bluebird`
- `guest : pixelPuff`
- `auditor : forestKey`

## How To Run

This is a static web project. Serve the folder locally and open it in your browser.

### Option 1: Python HTTP server

```powershell
python -m http.server
```

Open:

the URL shown in your terminal output.

### Option 2: Live Server

1. Open the folder in Cursor/VS Code.
2. Open `index.html`.
3. Start with Live Server.

## Usage

1. Enter a username/password and click **Login** for manual validation.
2. Click **Start Dictionary Attack** to run the automated attack.
3. Use **Pause**, **Stop**, **Reset session**, and **Clear log** while testing.
4. Toggle lockout and adjust thresholds/delay to compare outcomes.

## Educational Note

This project is for defensive security education and simulation only. Use only in authorized environments.

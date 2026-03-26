# Calendar Widget

A floating, always-on-top Google Calendar widget for macOS. Shows your day's events in a compact timeline that hovers over all windows — so you always know what you should be working on.

![calendar-widget](https://img.shields.io/badge/platform-macOS-blue) ![electron](https://img.shields.io/badge/built%20with-Electron-47848f)

## Why

If you time-block your calendar, you know the problem: your calendar lives in a browser tab you can't see while you're actually working. This widget floats on top of everything — fullscreen apps, multiple monitors, all workspaces — giving you a persistent, glanceable view of your day.

## Features

- **Always on top** — floats over maximized and fullscreen windows
- **Draggable & resizable** — put it wherever works for you
- **All your calendars** — pulls from every visible Google Calendar, color-coded
- **Current time indicator** — red line showing where you are in the day
- **Current event highlight** — the event you should be in right now is visually emphasized
- **Opacity slider** — make it semi-transparent so it doesn't block content
- **Global hotkey** — `Cmd+Shift+C` to toggle visibility
- **Menu bar tray icon** — show/hide, refresh, or quit from the tray
- **Auto-refresh** — updates every 5 minutes
- **Remembers position** — opens where you left it last time
- **Click to open** — click any event to open it in Google Calendar

## Setup

### 1. Install Node.js

```bash
brew install node
```

Or download from [nodejs.org](https://nodejs.org).

### 2. Get Google Calendar API Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project (or select an existing one)
3. Search for **Google Calendar API** and click **Enable**
4. Go to **APIs & Services → OAuth consent screen**
   - Choose **External** for user type
   - Fill in the app name and your email
   - Under **Test users**, add your Google email
5. Go to **APIs & Services → Credentials**
6. Click **Create Credentials → OAuth 2.0 Client ID**
7. Choose **Desktop app** as the application type
8. Download the JSON file
9. Rename it to `credentials.json` and place it in the project root

### 3. Install & Run

```bash
git clone https://github.com/jamesamanganiello/calendar-widget.git
cd calendar-widget
npm install
npm start
```

### 4. Authenticate

Click **Sign In** in the widget. Your browser will open for Google OAuth. After authorizing, your calendar events will load automatically.

> Google will show an "unverified app" warning since this is a personal project — click **Continue** to proceed.

## Usage

| Action | How |
|---|---|
| Move the widget | Drag the title bar |
| Resize | Drag any edge or corner |
| Adjust transparency | Use the opacity slider below the title bar |
| Toggle visibility | `Cmd+Shift+C` or click the tray icon |
| Refresh events | Click ↻ in the title bar |
| Open an event | Click on it to open in Google Calendar |
| Quit | Click × or right-click the tray icon → Quit |

## Built With

- [Electron](https://www.electronjs.org/) — cross-platform desktop apps with web tech
- [Google Calendar API](https://developers.google.com/calendar) — event data
- [electron-store](https://github.com/sindresorhus/electron-store) — persistent settings & auth tokens

## License

MIT

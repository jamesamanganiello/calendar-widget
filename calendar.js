const { google } = require('googleapis');
const http = require('http');
const url = require('url');
const open = require('child_process').exec;
const Store = require('electron-store');
const path = require('path');
const fs = require('fs');

const store = new Store();

// Load credentials from credentials.json (downloaded from Google Cloud Console)
function loadCredentials() {
  const credPath = path.join(__dirname, 'credentials.json');
  if (!fs.existsSync(credPath)) {
    throw new Error(
      'Missing credentials.json — download it from Google Cloud Console:\n' +
      '1. Go to console.cloud.google.com\n' +
      '2. Create a project, enable Google Calendar API\n' +
      '3. Create OAuth 2.0 credentials (Desktop app)\n' +
      '4. Download and save as credentials.json in the calendar-widget folder'
    );
  }
  const creds = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
  const { client_id, client_secret } = creds.installed || creds.web;
  return { client_id, client_secret };
}

function getOAuth2Client() {
  const { client_id, client_secret } = loadCredentials();
  return new google.auth.OAuth2(
    client_id,
    client_secret,
    'http://localhost:3847/oauth2callback'
  );
}

async function authenticate() {
  const oauth2Client = getOAuth2Client();

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/calendar.readonly'],
    prompt: 'consent',
  });

  // Open browser for auth
  const openCmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
  open(`${openCmd} "${authUrl}"`);

  // Wait for the callback
  const code = await new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      const query = url.parse(req.url, true).query;
      if (query.code) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<html><body><h2>Authenticated! You can close this tab.</h2></body></html>');
        server.close();
        resolve(query.code);
      } else if (query.error) {
        res.writeHead(400, { 'Content-Type': 'text/html' });
        res.end(`<html><body><h2>Error: ${query.error}</h2></body></html>`);
        server.close();
        reject(new Error(query.error));
      }
    });
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        // Kill whatever is on the port and retry
        server.close();
        setTimeout(() => server.listen(3847), 1000);
      } else {
        reject(err);
      }
    });
    server.listen(3847);
  });

  const { tokens } = await oauth2Client.getToken(code);
  store.set('tokens', tokens);
  return tokens;
}

async function getAuthenticatedClient() {
  const oauth2Client = getOAuth2Client();
  const tokens = store.get('tokens');

  if (!tokens) {
    throw new Error('NOT_AUTHENTICATED');
  }

  oauth2Client.setCredentials(tokens);

  // Handle token refresh
  oauth2Client.on('tokens', (newTokens) => {
    const updated = { ...tokens, ...newTokens };
    store.set('tokens', updated);
  });

  return oauth2Client;
}

// Calendar color mapping (Google Calendar API color IDs)
const CALENDAR_COLORS = {
  '1': '#7986cb', // Lavender
  '2': '#33b679', // Sage
  '3': '#8e24aa', // Grape
  '4': '#e67c73', // Flamingo
  '5': '#f6bf26', // Banana
  '6': '#f4511e', // Tangerine
  '7': '#039be5', // Peacock
  '8': '#616161', // Graphite
  '9': '#3f51b5', // Blueberry
  '10': '#0b8043', // Basil
  '11': '#d50000', // Tomato
};

async function getCalendarEvents() {
  const auth = await getAuthenticatedClient();
  const calendar = google.calendar({ version: 'v3', auth });

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  // Get list of calendars for colors
  const calList = await calendar.calendarList.list();
  const calendarColors = {};
  for (const cal of calList.data.items) {
    calendarColors[cal.id] = cal.backgroundColor || CALENDAR_COLORS[cal.colorId] || '#4285f4';
  }

  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin: startOfDay.toISOString(),
    timeMax: endOfDay.toISOString(),
    singleEvents: true,
    orderBy: 'startTime',
  });

  // Also fetch from other visible calendars
  const allEvents = [];

  for (const cal of calList.data.items) {
    if (!cal.selected) continue;
    try {
      const calEvents = await calendar.events.list({
        calendarId: cal.id,
        timeMin: startOfDay.toISOString(),
        timeMax: endOfDay.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
      });
      for (const event of calEvents.data.items || []) {
        if (event.status === 'cancelled') continue;
        const color = event.colorId
          ? CALENDAR_COLORS[event.colorId]
          : calendarColors[cal.id] || '#4285f4';

        allEvents.push({
          id: event.id,
          title: event.summary || '(No title)',
          start: event.start.dateTime || event.start.date,
          end: event.end.dateTime || event.end.date,
          allDay: !event.start.dateTime,
          color: color,
          calendarName: cal.summary,
          location: event.location,
          htmlLink: event.htmlLink,
          status: event.status,
        });
      }
    } catch (e) {
      // Skip calendars we can't access
    }
  }

  // Sort by start time
  allEvents.sort((a, b) => new Date(a.start) - new Date(b.start));
  return allEvents;
}

module.exports = { authenticate, getCalendarEvents };

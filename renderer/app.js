const HOUR_HEIGHT = 60; // pixels per hour
const START_HOUR = 6;   // 6 AM
const END_HOUR = 22;    // 10 PM
const TOTAL_HOURS = END_HOUR - START_HOUR;

let currentEvents = [];

// Format date for title bar
function formatDateLabel() {
  const now = new Date();
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  return now.toLocaleDateString('en-US', options);
}

// Format time for event display
function formatTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

// Convert time to Y position
function timeToY(dateStr) {
  const d = new Date(dateStr);
  const hours = d.getHours() + d.getMinutes() / 60;
  return (hours - START_HOUR) * HOUR_HEIGHT;
}

// Darken a hex color for text readability on colored background
function colorWithAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Check if a color is light
function isLightColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160;
}

// Render hour grid lines
function renderHourGrid() {
  const timeline = document.getElementById('timeline');
  timeline.style.height = `${TOTAL_HOURS * HOUR_HEIGHT}px`;

  for (let h = START_HOUR; h < END_HOUR; h++) {
    const row = document.createElement('div');
    row.className = 'hour-row';
    row.style.top = `${(h - START_HOUR) * HOUR_HEIGHT}px`;
    row.style.height = `${HOUR_HEIGHT}px`;

    const label = document.createElement('div');
    label.className = 'hour-label';
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const ampm = h >= 12 ? 'PM' : 'AM';
    label.textContent = `${hour12} ${ampm}`;

    row.appendChild(label);
    timeline.appendChild(row);
  }
}

// Detect overlapping events and assign columns
function layoutEvents(events) {
  const timedEvents = events.filter(e => !e.allDay);
  const columns = [];

  for (const event of timedEvents) {
    const start = new Date(event.start).getTime();
    const end = new Date(event.end).getTime();

    let placed = false;
    for (let col = 0; col < columns.length; col++) {
      const lastInCol = columns[col][columns[col].length - 1];
      const lastEnd = new Date(lastInCol.end).getTime();
      if (start >= lastEnd) {
        columns[col].push(event);
        event._col = col;
        placed = true;
        break;
      }
    }
    if (!placed) {
      event._col = columns.length;
      columns.push([event]);
    }
  }

  const totalCols = columns.length || 1;
  for (const event of timedEvents) {
    event._totalCols = totalCols;
  }

  return timedEvents;
}

// Render events on the timeline
function renderEvents(events) {
  const timeline = document.getElementById('timeline');
  const alldayContainer = document.getElementById('allday-container');
  const alldayEvents = document.getElementById('allday-events');

  // Clear existing events (keep hour rows)
  timeline.querySelectorAll('.event').forEach(el => el.remove());
  alldayEvents.innerHTML = '';

  const now = new Date();
  const allDay = events.filter(e => e.allDay);
  const timed = layoutEvents(events);

  // All-day events
  if (allDay.length > 0) {
    alldayContainer.classList.remove('hidden');
    for (const event of allDay) {
      const el = document.createElement('div');
      el.className = 'allday-event';
      el.style.background = colorWithAlpha(event.color, 0.3);
      el.style.color = event.color;
      el.textContent = event.title;
      if (event.htmlLink) {
        el.onclick = () => window.open(event.htmlLink);
      }
      alldayEvents.appendChild(el);
    }
  } else {
    alldayContainer.classList.add('hidden');
  }

  // Timed events
  for (const event of timed) {
    const startY = timeToY(event.start);
    const endY = timeToY(event.end);
    const height = Math.max(endY - startY, 20);

    const el = document.createElement('div');
    el.className = 'event';

    // Check if current
    const eventStart = new Date(event.start);
    const eventEnd = new Date(event.end);
    if (now >= eventStart && now <= eventEnd) {
      el.classList.add('current');
    }

    // Columns for overlapping
    const colWidth = (100 - 2) / event._totalCols; // -2 for margins
    const leftPct = event._col * colWidth;

    el.style.top = `${startY}px`;
    el.style.height = `${height}px`;
    el.style.background = colorWithAlpha(event.color, 0.2);
    el.style.borderLeftColor = event.color;

    if (event._totalCols > 1) {
      el.style.left = `calc(52px + ${leftPct}%)`;
      el.style.width = `calc(${colWidth}% - 8px)`;
      el.style.right = 'auto';
    }

    const textColor = isLightColor(event.color) ? event.color : '#fff';

    const title = document.createElement('div');
    title.className = 'event-title';
    title.style.color = textColor;
    title.textContent = event.title;

    const time = document.createElement('div');
    time.className = 'event-time';
    time.style.color = textColor;
    time.textContent = `${formatTime(event.start)} – ${formatTime(event.end)}`;

    el.appendChild(title);

    // Only show time + location if tall enough
    if (height > 30) {
      el.appendChild(time);
    }
    if (height > 45 && event.location) {
      const loc = document.createElement('div');
      loc.className = 'event-location';
      loc.style.color = textColor;
      loc.textContent = event.location;
      el.appendChild(loc);
    }

    if (event.htmlLink) {
      el.onclick = () => {
        require('electron').shell.openExternal(event.htmlLink);
      };
    }

    timeline.appendChild(el);
  }
}

// Update the "now" line position
function updateNowLine() {
  const nowLine = document.getElementById('now-line');
  const container = document.getElementById('timeline-container');
  const now = new Date();
  const hours = now.getHours() + now.getMinutes() / 60;

  if (hours >= START_HOUR && hours <= END_HOUR) {
    const y = (hours - START_HOUR) * HOUR_HEIGHT;
    nowLine.style.display = 'block';
    nowLine.style.top = `${y}px`;
  } else {
    nowLine.style.display = 'none';
  }
}

// Scroll to current time
function scrollToNow() {
  const container = document.getElementById('timeline-container');
  const now = new Date();
  const hours = now.getHours() + now.getMinutes() / 60;
  const y = (hours - START_HOUR) * HOUR_HEIGHT;
  container.scrollTop = Math.max(0, y - container.clientHeight / 3);
}

// Re-check which event is "current" every minute
function updateCurrentHighlight() {
  const now = new Date();
  document.querySelectorAll('.event').forEach(el => {
    el.classList.remove('current');
  });

  // Re-render handles this, but for efficiency we just update classes
  if (currentEvents.length > 0) {
    renderEvents(currentEvents);
  }
  updateNowLine();
}

// Initialize
async function init() {
  document.getElementById('date-label').textContent = formatDateLabel();
  renderHourGrid();
  updateNowLine();

  // Button handlers
  document.getElementById('btn-close').onclick = () => window.calendarAPI.closeApp();
  document.getElementById('btn-minimize').onclick = () => window.calendarAPI.minimizeApp();
  document.getElementById('btn-refresh').onclick = async () => {
    try {
      const events = await window.calendarAPI.getEvents();
      currentEvents = events;
      renderEvents(events);
    } catch (e) {
      console.error(e);
    }
  };

  document.getElementById('opacity-slider').oninput = (e) => {
    window.calendarAPI.setOpacity(e.target.value / 100);
  };

  document.getElementById('btn-auth').onclick = async () => {
    try {
      const events = await window.calendarAPI.startAuth();
      currentEvents = events;
      document.getElementById('auth-screen').classList.add('hidden');
      renderEvents(events);
      scrollToNow();
    } catch (e) {
      console.error('Auth failed:', e);
    }
  };

  // Listen for event updates from main process
  window.calendarAPI.onEventsUpdated((events) => {
    currentEvents = events;
    document.getElementById('auth-screen').classList.add('hidden');
    renderEvents(events);
    scrollToNow();
  });

  window.calendarAPI.onAuthError((msg) => {
    if (msg === 'NOT_AUTHENTICATED') {
      document.getElementById('auth-screen').classList.remove('hidden');
    }
  });

  // Try to load events
  try {
    const events = await window.calendarAPI.getEvents();
    currentEvents = events;
    renderEvents(events);
    scrollToNow();
  } catch (e) {
    console.error('Init error:', e);
    // Show auth screen for any auth-related error
    document.getElementById('auth-screen').classList.remove('hidden');
    // Show more specific hint if credentials are missing
    if (e.message?.includes('credentials.json')) {
      document.getElementById('auth-hint').textContent = e.message;
    }
  }

  // Update now line every 30 seconds
  setInterval(() => {
    updateNowLine();
  }, 30000);

  // Re-render events every minute to update "current" highlight
  setInterval(() => {
    if (currentEvents.length > 0) {
      renderEvents(currentEvents);
    }
  }, 60000);

  // Update date label at midnight
  setInterval(() => {
    document.getElementById('date-label').textContent = formatDateLabel();
  }, 60000);
}

init();

/**
 * Main view for Shift Visualizer
 * Handles rendering and interactions for the main shift display
 */

import { formatDisplayDate } from './dateUtils.js';
import { getShiftColor } from './shiftModel.js';

/**
 * Render the main view
 * @param {string} dateString - Date to display (YYYY-MM-DD)
 * @param {ShiftManager|null} shiftManager - ShiftManager instance or null
 * @returns {string} HTML string for main view
 */
export function renderMainView(dateString, shiftManager) {
  // If no shift manager, show "no data" state
  if (!shiftManager || shiftManager.getAllShifts().length === 0) {
    return renderNoDataState();
  }

  const displayDate = formatDisplayDate(dateString);
  const shifts = shiftManager.getShiftsForDate(dateString);
  const overnightEnds = shiftManager.getOvernightEndsForDate(dateString);

  return `
    <div class="main-container">
      ${renderDateNavigation(displayDate)}
      ${overnightEnds.length > 0 ? renderOvernightEnd(overnightEnds) : ''}
      ${renderShiftDetails(shifts, shiftManager)}
      ${renderSettingsButton()}
    </div>
  `;
}

/**
 * Render date navigation bar
 * @param {string} displayDate - Formatted date string
 * @returns {string} HTML string for date navigation
 */
function renderDateNavigation(displayDate) {
  return `
    <div class="date-navigation">
      <div class="nav-buttons">
        <button id="prev-day-button" class="btn btn-primary nav-button">
          ← Previous Day
        </button>
      </div>
      <div class="date-display">${displayDate}</div>
      <div class="nav-buttons">
        <button id="next-day-button" class="btn btn-primary nav-button">
          Next Day →
        </button>
      </div>
    </div>
  `;
}

/**
 * Render overnight shift end notification
 * @param {string[]} endTimes - End times (HH:MM) of yesterday's overnight shifts
 * @returns {string} HTML string for overnight end display
 */
function renderOvernightEnd(endTimes) {
  const body = endTimes.length === 1
    ? `<p>A shift from yesterday ends today at <strong>${endTimes[0]}</strong></p>`
    : `<p>${endTimes.length} shifts from yesterday end today at ${endTimes.map(t => `<strong>${t}</strong>`).join(', ')}</p>`;

  return `
    <div class="card overnight-end">
      <h3>Yesterday's Shift End</h3>
      ${body}
    </div>
  `;
}

/**
 * Render shift details for the current date
 * @param {Array} shifts - Shift objects for the date (may be empty)
 * @param {ShiftManager} shiftManager - ShiftManager instance
 * @returns {string} HTML string for shift details
 */
function renderShiftDetails(shifts, shiftManager) {
  // Only entries with working hours count as shifts
  const workingShifts = shifts.filter(shift => shiftManager.hasShift(shift));

  if (workingShifts.length === 0) {
    return `
      <div class="card">
        <h3>Today's Shift</h3>
        <p class="no-shift">No shift scheduled for this day.</p>
      </div>
    `;
  }

  const multiple = workingShifts.length > 1;
  return workingShifts
    .map((shift, index) => {
      const title = multiple
        ? `Today's Shift ${index + 1} of ${workingShifts.length}`
        : "Today's Shift";
      return renderShiftCard(shift, title, shiftManager);
    })
    .join('');
}

/**
 * Render a single shift card
 * @param {object} shift - Shift object with working hours
 * @param {string} title - Card heading
 * @param {ShiftManager} shiftManager - ShiftManager instance
 * @returns {string} HTML string for the shift card
 */
function renderShiftCard(shift, title, shiftManager) {
  // Apply default values per PRD
  const startTime = shift.start_time || '00:00';
  const endTime = shift.end_time || '23:59';
  const shiftType = shift.shift_type;
  const isOvernight = shiftManager.isOvernightShift(shift);

  // Get background color for shift type
  const backgroundColor = getShiftColor(shiftType);

  return `
    <div class="shift-card" style="background-color: ${backgroundColor}">
      <h3>${title}</h3>
      ${shiftType ? `<p><strong>Shift Type:</strong> ${escapeHtml(shiftType)}</p>` : ''}
      <p><strong>Start Time:</strong> ${startTime}</p>
      <p>
        <strong>End Time:</strong> ${endTime}
        ${isOvernight ? '<span class="tomorrow-indicator">(tomorrow)</span>' : ''}
      </p>
    </div>
  `;
}

/**
 * Render settings button
 * @returns {string} HTML string for settings button
 */
function renderSettingsButton() {
  return `
    <div class="settings-button-container">
      <button id="settings-button" class="btn btn-outline">⚙ Settings</button>
    </div>
  `;
}

/**
 * Render no data state
 * @returns {string} HTML string for no data state
 */
function renderNoDataState() {
  return `
    <div class="main-container">
      <h1>Shift Visualizer</h1>
      <div class="card">
        <div class="message message-info">
          <strong>No shift data found.</strong>
          <p>Please go to Settings to add your shift plan JSON.</p>
        </div>
      </div>
      <div class="settings-button-container">
        <button id="settings-button" class="btn btn-primary">Go to Settings</button>
      </div>
    </div>
  `;
}

/**
 * Attach event listeners to main view elements
 * @param {object} callbacks - Callback functions {onPreviousDay, onNextDay, onSettings}
 */
export function attachMainViewEvents(callbacks) {
  const prevButton = document.getElementById('prev-day-button');
  const nextButton = document.getElementById('next-day-button');
  const settingsButton = document.getElementById('settings-button');

  if (prevButton) {
    prevButton.addEventListener('click', () => {
      if (callbacks.onPreviousDay) {
        callbacks.onPreviousDay();
      }
    });
  }

  if (nextButton) {
    nextButton.addEventListener('click', () => {
      if (callbacks.onNextDay) {
        callbacks.onNextDay();
      }
    });
  }

  if (settingsButton) {
    settingsButton.addEventListener('click', () => {
      if (callbacks.onSettings) {
        callbacks.onSettings();
      }
    });
  }
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

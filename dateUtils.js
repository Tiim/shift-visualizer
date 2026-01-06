/**
 * Date utility functions for Shift Visualizer
 * All functions work with YYYY-MM-DD string format
 */

/**
 * Get today's date as YYYY-MM-DD string
 * @returns {string} Today's date in YYYY-MM-DD format
 */
export function getToday() {
  const now = new Date();
  return formatDate(now);
}

/**
 * Format a Date object to YYYY-MM-DD string
 * @param {Date} date - Date object to format
 * @returns {string} Formatted date string (YYYY-MM-DD)
 */
export function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse YYYY-MM-DD string to Date object
 * Uses noon (12:00) to avoid DST issues
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {Date} Date object
 */
export function parseDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  // Use noon to avoid DST issues
  return new Date(year, month - 1, day, 12, 0, 0);
}

/**
 * Add or subtract days from a date string
 * @param {string} dateString - Starting date in YYYY-MM-DD format
 * @param {number} days - Number of days to add (negative to subtract)
 * @returns {string} Resulting date in YYYY-MM-DD format
 */
export function addDays(dateString, days) {
  const date = parseDate(dateString);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

/**
 * Get the day of week abbreviation for a date
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {string} Day abbreviation (e.g., "Mon", "Tue")
 */
export function getDayOfWeek(dateString) {
  const date = parseDate(dateString);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[date.getDay()];
}

/**
 * Format a date string for display
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {string} Formatted string (e.g., "Tue, 6 Jan 2026")
 */
export function formatDisplayDate(dateString) {
  const date = parseDate(dateString);
  const dayOfWeek = getDayOfWeek(dateString);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();

  return `${dayOfWeek}, ${day} ${month} ${year}`;
}

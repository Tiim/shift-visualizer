/**
 * Shift data model and business logic for Shift Visualizer
 */

import { addDays } from './dateUtils.js';

/**
 * ShiftManager class to manage shift data and operations
 */
export class ShiftManager {
  /**
   * Create a ShiftManager instance
   * @param {Array} shiftsArray - Array of shift objects
   */
  constructor(shiftsArray = []) {
    this.shiftsArray = shiftsArray;
    this.shiftsByDate = new Map();
    this._buildIndex();
  }

  /**
   * Build internal date index for O(1) lookups.
   * Each date maps to an array of shifts, so multiple shifts on the same
   * date are supported. Data with one shift per date works unchanged.
   * @private
   */
  _buildIndex() {
    this.shiftsByDate.clear();
    for (const shift of this.shiftsArray) {
      if (!shift.day) {
        continue;
      }
      if (!this.shiftsByDate.has(shift.day)) {
        this.shiftsByDate.set(shift.day, []);
      }
      this.shiftsByDate.get(shift.day).push(shift);
    }
    // Keep each day's shifts in chronological order of start time
    for (const shifts of this.shiftsByDate.values()) {
      shifts.sort((a, b) => effectiveStart(a).localeCompare(effectiveStart(b)));
    }
  }

  /**
   * Get all shifts for a specific date, sorted by start time
   * @param {string} dateString - Date in YYYY-MM-DD format
   * @returns {Array} Array of shift objects (empty if none)
   */
  getShiftsForDate(dateString) {
    return this.shiftsByDate.get(dateString) || [];
  }

  /**
   * Get the first shift for a specific date.
   * Kept for backwards compatibility; prefer getShiftsForDate().
   * @param {string} dateString - Date in YYYY-MM-DD format
   * @returns {object|null} Shift object or null if not found
   */
  getShiftForDate(dateString) {
    return this.getShiftsForDate(dateString)[0] || null;
  }

  /**
   * Get end times of all overnight shifts from the previous day that end on the given date
   * @param {string} dateString - Date in YYYY-MM-DD format
   * @returns {string[]} End times (HH:MM), sorted; empty if none
   */
  getOvernightEndsForDate(dateString) {
    const previousDate = addDays(dateString, -1);
    return this.getShiftsForDate(previousDate)
      .filter(shift => this.isOvernightShift(shift))
      .map(shift => shift.end_time)
      .sort();
  }

  /**
   * Check if previous day's shift ends on the given date (overnight shift).
   * Kept for backwards compatibility; prefer getOvernightEndsForDate().
   * @param {string} dateString - Date in YYYY-MM-DD format
   * @returns {string|null} Latest end time (HH:MM) if an overnight shift ends on this date, null otherwise
   */
  getOvernightEndForDate(dateString) {
    const ends = this.getOvernightEndsForDate(dateString);
    return ends.length > 0 ? ends[ends.length - 1] : null;
  }

  /**
   * Check if a shift is an overnight shift (ends the next day)
   * @param {object} shift - Shift object
   * @returns {boolean} True if shift ends the next day
   */
  isOvernightShift(shift) {
    if (!shift) {
      return false;
    }

    // Handle null values per PRD
    // If both start_time and end_time are null, it's not a shift
    if (!shift.start_time && !shift.end_time) {
      return false;
    }

    const startTime = shift.start_time || '00:00';
    const endTime = shift.end_time || '23:59';

    // If end_time < start_time, it's overnight
    return endTime < startTime;
  }

  /**
   * Check if a shift has valid working hours
   * @param {object} shift - Shift object
   * @returns {boolean} True if shift has at least start or end time
   */
  hasShift(shift) {
    if (!shift) {
      return false;
    }
    // A shift exists if at least one of start_time or end_time is not null
    return !(!shift.start_time && !shift.end_time);
  }

  /**
   * Merge new shifts with existing data.
   * For every date present in the new data, all existing shifts on that date
   * are replaced by the new shifts for that date (one or many). Dates not in
   * the new data are left untouched. With one shift per date this behaves
   * exactly like the previous "overwrite the date" semantics.
   * @param {Array} newShiftsArray - Array of new shift objects
   */
  mergeShifts(newShiftsArray) {
    const validNewShifts = newShiftsArray.filter(shift => shift && shift.day);
    const replacedDays = new Set(validNewShifts.map(shift => shift.day));

    this.shiftsArray = this.shiftsArray
      .filter(shift => !replacedDays.has(shift.day))
      .concat(validNewShifts);

    // Rebuild index after merging
    this._buildIndex();
  }

  /**
   * Get all shifts as an array
   * @returns {Array} Array of all shift objects
   */
  getAllShifts() {
    return this.shiftsArray;
  }
}

/**
 * Start time used for ordering shifts within a day (null start defaults to 00:00)
 * @param {object} shift - Shift object
 * @returns {string} HH:MM start time
 */
function effectiveStart(shift) {
  return shift.start_time || '00:00';
}

/**
 * Generate a consistent color for a shift type using hash-based HSL
 * @param {string|null} shiftType - Shift type identifier
 * @returns {string} HSL color string
 */
export function getShiftColor(shiftType) {
  // Default gray for null shift type
  if (!shiftType) {
    return '#F0F0F0';
  }

  // Hash the shift type string to a number
  let hash = 0;
  for (let i = 0; i < shiftType.length; i++) {
    hash = shiftType.charCodeAt(i) + ((hash << 5) - hash);
  }

  // Convert to HSL for better color distribution
  const hue = Math.abs(hash) % 360;
  const saturation = 60; // 60% saturation
  const lightness = 75;  // 75% lightness (pastel colors)

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

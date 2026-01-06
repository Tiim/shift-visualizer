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
   * Build internal date index for O(1) lookups
   * @private
   */
  _buildIndex() {
    this.shiftsByDate.clear();
    for (const shift of this.shiftsArray) {
      if (shift.day) {
        this.shiftsByDate.set(shift.day, shift);
      }
    }
  }

  /**
   * Get shift for a specific date
   * @param {string} dateString - Date in YYYY-MM-DD format
   * @returns {object|null} Shift object or null if not found
   */
  getShiftForDate(dateString) {
    return this.shiftsByDate.get(dateString) || null;
  }

  /**
   * Check if previous day's shift ends on the given date (overnight shift)
   * @param {string} dateString - Date in YYYY-MM-DD format
   * @returns {string|null} End time (HH:MM) if overnight shift ends on this date, null otherwise
   */
  getOvernightEndForDate(dateString) {
    const previousDate = addDays(dateString, -1);
    const previousShift = this.getShiftForDate(previousDate);

    if (!previousShift) {
      return null;
    }

    if (!this.isOvernightShift(previousShift)) {
      return null;
    }

    return previousShift.end_time;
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
   * Merge new shifts with existing data
   * Overwrites shifts for dates that already exist, adds new dates
   * @param {Array} newShiftsArray - Array of new shift objects
   */
  mergeShifts(newShiftsArray) {
    for (const newShift of newShiftsArray) {
      if (!newShift.day) {
        continue; // Skip shifts without valid day
      }

      // Find existing shift with same date
      const existingIndex = this.shiftsArray.findIndex(s => s.day === newShift.day);

      if (existingIndex >= 0) {
        // Replace existing shift
        this.shiftsArray[existingIndex] = newShift;
      } else {
        // Add new shift
        this.shiftsArray.push(newShift);
      }
    }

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

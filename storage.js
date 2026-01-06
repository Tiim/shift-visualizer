/**
 * localStorage interface for Shift Visualizer
 * Handles reading and writing shift data to browser localStorage
 */

const STORAGE_KEY = 'shiftVisualizerData';

/**
 * Check if localStorage is available
 * @returns {boolean} True if localStorage is accessible
 */
export function isStorageAvailable() {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Load shifts data from localStorage
 * @returns {object|null} Parsed shifts data object or null if not found/invalid
 */
export function loadShifts() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      return null;
    }
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to load shifts from localStorage:', error);
    return null;
  }
}

/**
 * Save shifts data to localStorage
 * @param {object} shiftsData - Shifts data object with {shifts: [...]} structure
 * @returns {object} Result object with {success: boolean, error?: string}
 */
export function saveShifts(shiftsData) {
  try {
    const jsonString = JSON.stringify(shiftsData);
    localStorage.setItem(STORAGE_KEY, jsonString);
    return { success: true };
  } catch (error) {
    console.error('Failed to save shifts to localStorage:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred while saving'
    };
  }
}

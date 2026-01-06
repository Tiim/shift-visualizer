/**
 * Main application orchestrator for Shift Visualizer
 * Manages application state, view switching, and event handling
 */

import { getToday, addDays } from './dateUtils.js';
import { loadShifts, saveShifts, isStorageAvailable } from './storage.js';
import { ShiftManager } from './shiftModel.js';
import { validateShiftJSON } from './validation.js';
import { renderMainView, attachMainViewEvents } from './mainView.js';
import { renderSettingsView, attachSettingsViewEvents, showValidationError, showSuccessMessage, hideMessage } from './settingsView.js';

/**
 * Main Application class
 */
class App {
  constructor() {
    this.currentView = 'main';
    this.currentViewDate = getToday();
    this.shiftManager = null;

    this.mainContainer = document.getElementById('main-view');
    this.settingsContainer = document.getElementById('settings-view');

    // Check localStorage availability
    if (!isStorageAvailable()) {
      console.warn('localStorage is not available. Data will not persist.');
      this.showStorageWarning();
    }
  }

  /**
   * Initialize the application
   */
  init() {
    // Load existing data from localStorage
    const savedData = loadShifts();

    if (savedData && savedData.shifts && Array.isArray(savedData.shifts)) {
      this.shiftManager = new ShiftManager(savedData.shifts);
    }

    // Show main view
    this.showMainView();
  }

  /**
   * Show the main view
   */
  showMainView() {
    this.currentView = 'main';

    // Update visibility
    this.mainContainer.style.display = 'block';
    this.settingsContainer.style.display = 'none';

    // Render main view
    const html = renderMainView(this.currentViewDate, this.shiftManager);
    this.mainContainer.innerHTML = html;

    // Attach event listeners
    attachMainViewEvents({
      onPreviousDay: () => this.handleNavigateDay(-1),
      onNextDay: () => this.handleNavigateDay(1),
      onSettings: () => this.showSettingsView()
    });
  }

  /**
   * Show the settings view
   */
  showSettingsView() {
    this.currentView = 'settings';

    // Update visibility
    this.mainContainer.style.display = 'none';
    this.settingsContainer.style.display = 'block';

    // Get current data for display
    const currentData = this.shiftManager
      ? { shifts: this.shiftManager.getAllShifts() }
      : null;

    // Render settings view
    const html = renderSettingsView(currentData);
    this.settingsContainer.innerHTML = html;

    // Attach event listeners
    attachSettingsViewEvents({
      onSave: (jsonString) => this.handleSaveShifts(jsonString),
      onBack: () => this.showMainView()
    });
  }

  /**
   * Handle day navigation
   * @param {number} direction - -1 for previous day, +1 for next day
   */
  handleNavigateDay(direction) {
    this.currentViewDate = addDays(this.currentViewDate, direction);
    this.showMainView();
  }

  /**
   * Handle saving shift data
   * @param {string} jsonString - JSON string to save
   */
  handleSaveShifts(jsonString) {
    // Hide any previous messages
    hideMessage();

    // Validate JSON
    const validationResult = validateShiftJSON(jsonString);

    if (!validationResult.valid) {
      // Show validation errors
      showValidationError(validationResult.errors);
      return;
    }

    // Validation passed - save the data
    if (this.shiftManager) {
      // Merge with existing data
      this.shiftManager.mergeShifts(validationResult.data.shifts);
    } else {
      // Create new shift manager
      this.shiftManager = new ShiftManager(validationResult.data.shifts);
    }

    // Persist to localStorage
    const saveResult = saveShifts({ shifts: this.shiftManager.getAllShifts() });

    if (!saveResult.success) {
      // Show save error
      showValidationError([`Failed to save: ${saveResult.error}`]);
      return;
    }

    // Show success message
    showSuccessMessage('Shifts saved successfully!');

    // Re-render settings view with updated data
    setTimeout(() => {
      this.showSettingsView();
    }, 1500);
  }

  /**
   * Show warning if localStorage is unavailable
   */
  showStorageWarning() {
    // This would show a warning to the user
    // For now, just log to console
    console.warn('localStorage is not available - data will not persist between sessions');
  }
}

/**
 * Initialize app when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});

/**
 * Settings view for Shift Visualizer
 * Handles rendering and interactions for the settings screen
 */

/**
 * AI prompt text explaining JSON format
 */
const AI_PROMPT = `Convert your shift plan into JSON format with the following structure:

{
  "shifts": [
    {
      "day": "YYYY-MM-DD",
      "shift_type": "string or null",
      "start_time": "HH:MM or null",
      "end_time": "HH:MM or null"
    }
  ]
}

Example:
{
  "shifts": [
    {"day": "2026-01-01", "shift_type": "1", "start_time": "08:30", "end_time": "17:00"},
    {"day": "2026-01-02", "shift_type": "ABC", "start_time": "22:00", "end_time": "07:00"},
    {"day": "2026-01-03", "shift_type": null, "start_time": null, "end_time": null},
    {"day": "2026-01-04", "shift_type": "Early", "start_time": "06:00", "end_time": "10:00"},
    {"day": "2026-01-04", "shift_type": "Late", "start_time": "18:00", "end_time": "22:00"}
  ]
}

Notes:
- day: Required, ISO date format (YYYY-MM-DD)
- Multiple shifts on the same day: add one entry per shift with the same day
- shift_type: Optional identifier for shift type
- start_time: 24-hour format (HH:MM) or null
- end_time: 24-hour format (HH:MM) or null
- If end_time < start_time, the shift ends the next day (overnight shift)
- If both start_time and end_time are null, it's marked as "no shift"`;

/**
 * Render the settings view
 * @param {object|null} currentData - Current shift data object {shifts: [...]}
 * @returns {string} HTML string for settings view
 */
export function renderSettingsView(currentData) {
  const jsonValue = currentData
    ? JSON.stringify(currentData, null, 2)
    : '';

  return `
    <div class="settings-container">
      <h1>Settings</h1>

      <div class="form-group">
        <label for="ai-prompt">AI Prompt (for reference - copy this to convert your shift plan):</label>
        <textarea
          id="ai-prompt"
          readonly
          class="ai-prompt-textarea"
        >${AI_PROMPT}</textarea>
      </div>

      <div class="form-group">
        <label for="shift-json">Shift Plan JSON:</label>
        <textarea
          id="shift-json"
          placeholder="Paste your shift JSON here..."
        >${jsonValue}</textarea>
      </div>

      <div id="validation-message" class="hidden"></div>

      <div class="form-actions">
        <button id="save-button" class="btn btn-primary">Save</button>
        <button id="back-button" class="btn btn-secondary">Back</button>
      </div>
    </div>
  `;
}

/**
 * Attach event listeners to settings view elements
 * @param {object} callbacks - Callback functions {onSave, onBack}
 */
export function attachSettingsViewEvents(callbacks) {
  const saveButton = document.getElementById('save-button');
  const backButton = document.getElementById('back-button');
  const jsonTextarea = document.getElementById('shift-json');

  if (saveButton) {
    saveButton.addEventListener('click', () => {
      const jsonString = jsonTextarea.value.trim();
      if (callbacks.onSave) {
        callbacks.onSave(jsonString);
      }
    });
  }

  if (backButton) {
    backButton.addEventListener('click', () => {
      if (callbacks.onBack) {
        callbacks.onBack();
      }
    });
  }
}

/**
 * Show validation error message
 * @param {string[]} errorMessages - Array of error messages
 */
export function showValidationError(errorMessages) {
  const messageDiv = document.getElementById('validation-message');
  if (!messageDiv) return;

  messageDiv.className = 'message message-error';
  messageDiv.innerHTML = `
    <strong>Validation Error:</strong>
    <ul class="error-list">
      ${errorMessages.map(error => `<li>${escapeHtml(error)}</li>`).join('')}
    </ul>
  `;
}

/**
 * Show success message
 * @param {string} message - Success message to display
 */
export function showSuccessMessage(message = 'Shifts saved successfully!') {
  const messageDiv = document.getElementById('validation-message');
  if (!messageDiv) return;

  messageDiv.className = 'message message-success';
  messageDiv.textContent = message;

  // Auto-hide success message after 3 seconds
  setTimeout(() => {
    messageDiv.className = 'hidden';
    messageDiv.textContent = '';
  }, 3000);
}

/**
 * Hide any displayed message
 */
export function hideMessage() {
  const messageDiv = document.getElementById('validation-message');
  if (messageDiv) {
    messageDiv.className = 'hidden';
    messageDiv.textContent = '';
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

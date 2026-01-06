/**
 * JSON validation for Shift Visualizer
 * Validates shift data format and structure
 */

/**
 * Validate shift JSON string
 * @param {string} jsonString - JSON string to validate
 * @returns {object} Validation result: {valid: boolean, data: object|null, errors: string[]}
 */
export function validateShiftJSON(jsonString) {
  const result = {
    valid: false,
    data: null,
    errors: []
  };

  // Step 1: Parse JSON
  try {
    result.data = JSON.parse(jsonString);
  } catch (e) {
    result.errors.push(`Invalid JSON syntax: ${e.message}`);
    return result;
  }

  // Step 2: Check for shifts array
  if (!result.data.shifts || !Array.isArray(result.data.shifts)) {
    result.errors.push('JSON must contain a "shifts" array at the top level');
    return result;
  }

  // Step 3: Validate each shift entry
  const validShifts = [];
  result.data.shifts.forEach((shift, index) => {
    const shiftErrors = validateShiftEntry(shift, index);
    if (shiftErrors.length > 0) {
      result.errors.push(...shiftErrors);
    } else {
      validShifts.push(shift);
    }
  });

  // Step 4: Determine if validation passed
  if (validShifts.length > 0) {
    result.valid = true;
    result.data.shifts = validShifts;
  } else if (result.errors.length === 0) {
    result.errors.push('No valid shift entries found');
  }

  return result;
}

/**
 * Validate a single shift entry
 * @param {object} shift - Shift object to validate
 * @param {number} index - Index of shift in array (for error messages)
 * @returns {string[]} Array of error messages (empty if valid)
 */
function validateShiftEntry(shift, index) {
  const errors = [];

  // Check if shift is an object
  if (typeof shift !== 'object' || shift === null) {
    errors.push(`Shift ${index}: Must be an object`);
    return errors;
  }

  // Required: day field with valid format
  if (!shift.day) {
    errors.push(`Shift ${index}: Missing required "day" field`);
  } else if (typeof shift.day !== 'string') {
    errors.push(`Shift ${index}: "day" must be a string`);
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(shift.day)) {
    errors.push(`Shift ${index}: Invalid "day" format (expected YYYY-MM-DD, got "${shift.day}")`);
  } else {
    // Validate that it's a real date
    const [year, month, day] = shift.day.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      errors.push(`Shift ${index}: Invalid date "${shift.day}"`);
    }
  }

  // Optional but typed: shift_type (string or null)
  if (shift.shift_type !== undefined && shift.shift_type !== null && typeof shift.shift_type !== 'string') {
    errors.push(`Shift ${index}: "shift_type" must be a string or null (got ${typeof shift.shift_type})`);
  }

  // Optional but typed: start_time (HH:MM format or null)
  if (shift.start_time !== null && shift.start_time !== undefined) {
    if (typeof shift.start_time !== 'string') {
      errors.push(`Shift ${index}: "start_time" must be a string or null (got ${typeof shift.start_time})`);
    } else if (!/^\d{2}:\d{2}$/.test(shift.start_time)) {
      errors.push(`Shift ${index}: Invalid "start_time" format (expected HH:MM, got "${shift.start_time}")`);
    } else {
      // Validate time range
      const [hours, minutes] = shift.start_time.split(':').map(Number);
      if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        errors.push(`Shift ${index}: Invalid "start_time" value "${shift.start_time}" (hours: 00-23, minutes: 00-59)`);
      }
    }
  }

  // Optional but typed: end_time (HH:MM format or null)
  if (shift.end_time !== null && shift.end_time !== undefined) {
    if (typeof shift.end_time !== 'string') {
      errors.push(`Shift ${index}: "end_time" must be a string or null (got ${typeof shift.end_time})`);
    } else if (!/^\d{2}:\d{2}$/.test(shift.end_time)) {
      errors.push(`Shift ${index}: Invalid "end_time" format (expected HH:MM, got "${shift.end_time}")`);
    } else {
      // Validate time range
      const [hours, minutes] = shift.end_time.split(':').map(Number);
      if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        errors.push(`Shift ${index}: Invalid "end_time" value "${shift.end_time}" (hours: 00-23, minutes: 00-59)`);
      }
    }
  }

  return errors;
}

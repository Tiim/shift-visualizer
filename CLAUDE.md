# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Shift Visualizer** is a client-side web application for visualizing daily work shifts with special handling for overnight shifts (shifts where end_time < start_time, indicating the shift ends the next day). The app is built with vanilla JavaScript ES6 modules, HTML, and CSS, with no build process or external dependencies.

**Key Features:**
- Browse shifts by date with Previous/Next day navigation
- Automatic overnight shift detection and display
- localStorage persistence (100% client-side, works offline)
- Merge capability to update existing shifts via JSON input
- Multiple shifts per date (one JSON entry per shift; single-shift data stays valid)
- Color-coded shifts based on shift_type (hash-based HSL generation)

## Running the Application

### Development
The application requires no build process. Simply open it in a browser:

```bash
# Option 1: Open directly (may have CORS issues with file:// protocol)
open index.html

# Option 2: Use a local web server (recommended for ES6 modules)
python -m http.server 8000
# Then navigate to http://localhost:8000

# Or with Node.js
npx http-server
```

### Testing
There are no automated tests. Manual testing involves:
1. Opening the app in a browser
2. Going to Settings and pasting the sample JSON from sample-data.json
3. Navigating between dates to verify shift display
4. Testing overnight shift detection (when end_time < start_time)

## Architecture

### Module Structure

The application follows a simple modular architecture with clear separation of concerns:

```
app.js (orchestrator)
├── dateUtils.js       # Pure date manipulation functions
├── storage.js         # localStorage interface
├── shiftModel.js      # Business logic for shift data
├── validation.js      # JSON validation logic
├── mainView.js        # Main view rendering
└── settingsView.js    # Settings view rendering
```

### Key Architecture Patterns

**1. App Class (app.js)**: Central orchestrator that manages:
- Application state (currentView, currentViewDate)
- View switching between main and settings views
- Event delegation to view-specific handlers
- Initialization flow

**2. ShiftManager (shiftModel.js)**: Core business logic class
- Maintains both an array (`shiftsArray`) and a Map (`shiftsByDate`, date → array of shifts sorted by start time) for O(1) lookups
- Handles overnight shift detection via time comparison
- Implements merge logic (new shifts replace all existing shifts of their dates, new dates are added)
- **Important**: Uses `_buildIndex()` after any mutation to rebuild the Map

**3. View/Rendering Pattern**: Separation between rendering and event handling
- Each view module exports:
  - `render*View()` function that returns HTML string
  - `attach*ViewEvents()` function that attaches event listeners
- Views are re-rendered on state changes (no virtual DOM or diffing)

**4. Data Flow**:
```
localStorage (JSON string)
  ↓ loadShifts()
ShiftManager (internal Map + Array)
  ↓ getShiftsForDate() / getOvernightEndsForDate()
View rendering
  ↓
DOM
```

### Overnight Shift Logic

This is the core domain logic of the application:

1. A shift is "overnight" if `end_time < start_time` (string comparison in HH:MM format)
2. On the shift's date: Display shows "End time: 07:00 (tomorrow)"
3. On the next date: Display shows "Yesterday's shift end: 07:00"
4. With multiple overnight shifts on one date, all their end times are listed on the next date
5. Implementation in `shiftModel.js:isOvernightShift()` and `shiftModel.js:getOvernightEndsForDate()`

### Null Handling

Per PRD, the app has specific null handling rules:
- If both `start_time` and `end_time` are null: "No shift"
- If `start_time` is null but `end_time` is set: Defaults to "00:00" start
- If `end_time` is null but `start_time` is set: Defaults to "23:59" end
- If `day` is invalid: Entry is discarded during validation

See `validation.js` for JSON schema validation and `shiftModel.js:hasShift()` for shift existence checks.

## Data Model

### JSON Format

```json
{
  "shifts": [
    {
      "day": "YYYY-MM-DD",        // Required, ISO date format; may repeat for multiple shifts per date
      "shift_type": "string|null", // Optional, any string or null
      "start_time": "HH:MM|null",  // Optional, 24-hour format or null
      "end_time": "HH:MM|null"     // Optional, 24-hour format or null
    }
  ]
}
```

### localStorage Key
- **Key**: `shiftVisualizerData` (defined in `storage.js:STORAGE_KEY`)
- **Value**: Stringified JSON matching the above format

### Internal Representation (ShiftManager)
- `shiftsArray`: Array of shift objects (source of truth)
- `shiftsByDate`: Map<string, object[]> for O(1) date lookups (shifts sorted by start time)
- Always rebuild Map via `_buildIndex()` after mutations

## Key Files and Functions

### dateUtils.js
Pure utility functions for date manipulation:
- `getToday()`: Returns current date as "YYYY-MM-DD"
- `addDays(dateString, days)`: Add/subtract days from a date string
- `formatDateDisplay(dateString)`: Format for display (e.g., "Tue, 6 Jan 2026")

### shiftModel.js
Core business logic:
- `ShiftManager.getShiftsForDate(dateString)`: Get all shifts for a date (sorted by start time)
- `ShiftManager.getShiftForDate(dateString)`: First shift for a date (backwards-compatible helper)
- `ShiftManager.getOvernightEndsForDate(dateString)`: Get end times of previous day's overnight shifts
- `ShiftManager.getOvernightEndForDate(dateString)`: Latest such end time or null (backwards-compatible helper)
- `ShiftManager.isOvernightShift(shift)`: Check if end_time < start_time
- `ShiftManager.mergeShifts(newShiftsArray)`: Merge/update shifts
- `getShiftColor(shiftType)`: Hash-based HSL color generation

### validation.js
JSON validation with detailed error messages:
- `validateShiftJSON(jsonString)`: Returns `{valid, data, errors}`
- Validates structure, required fields, date/time formats
- Called before saving in `app.js:handleSaveShifts()`

### mainView.js & settingsView.js
View layer with pure functions:
- Render functions return HTML strings
- Event attachment functions use event delegation
- No direct DOM manipulation outside of these modules

## Common Development Scenarios

### Adding a New Field to Shifts

1. Update the JSON validation in `validation.js` to allow the new field
2. Update `shiftModel.js` if business logic is needed
3. Update view rendering in `mainView.js` or `settingsView.js` to display the field
4. Update the AI prompt text in `settingsView.js` if needed

### Modifying Overnight Shift Logic

The overnight shift detection logic is in `shiftModel.js:isOvernightShift()`. Changes here will affect:
- How shifts are displayed in `mainView.js`
- The "Yesterday's shift end" calculation in `getOvernightEndForDate()`

### Adding New Views

Follow the existing pattern:
1. Create a new view module (e.g., `statsView.js`)
2. Export `renderStatsView()` and `attachStatsViewEvents()`
3. Add view container in `index.html`
4. Add view switching logic in `app.js`

### Color Scheme Changes

Shift colors are generated in `shiftModel.js:getShiftColor()` using hash-based HSL. To change:
- Adjust saturation/lightness values for different color palettes
- Or replace with a fixed color map if deterministic colors are needed

## Deployment & Cache Busting

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.
Asset URLs in `index.html` carry a `?v=dev` tag (stylesheet, `app.js`, and an import map
listing every module). The workflow replaces `dev` with the short commit hash, so browsers
fetch fresh files after each deploy. **When adding a new JS module, add it to the import map
in `index.html`**, otherwise it won't be cache-busted. JS files keep plain `./module.js` imports.

## Technical Constraints

- **No build process**: All code must be valid ES6 that runs directly in browsers
- **No external dependencies**: Vanilla JavaScript only
- **ES6 module syntax**: Use `import/export` (requires `type="module"` in HTML)
- **Browser compatibility**: Modern browsers with ES6 module support required
- **localStorage only**: No backend, no network calls, fully offline after initial load

## Important Implementation Notes

1. **Always rebuild index after mutations**: Call `_buildIndex()` after modifying `shiftsArray`
2. **String comparison for times**: Overnight detection relies on HH:MM string comparison (e.g., "07:00" < "22:00")
3. **Merge semantics**: `mergeShifts()` replaces all shifts for each date present in the new data, adds new dates; to change one shift on a multi-shift date, resend all of that date's shifts
4. **Re-render on state change**: Views are fully re-rendered (no incremental updates)
5. **Event delegation**: Events are attached after rendering via separate functions

## Product Requirements

For detailed product specifications, see `prd.md`. Key requirements:
- Multiple shifts per day supported (one JSON entry per shift); single-shift-per-day data remains valid
- Overnight shift detection based on time comparison
- Merge capability (not replace) when updating shift data
- Mobile-responsive design
- Clear visual indicators for overnight shifts

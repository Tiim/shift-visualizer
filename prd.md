# Shift Visualizer - Product Requirements Document

## 1. Product Overview

**Product Name:** Shift Visualizer
**Platform:** Web (client-side only, vanilla JavaScript, HTML, CSS)
**Storage:** `localStorage` in browser
**Purpose:** Visualize daily work shifts from a JSON-based shift plan, with special handling for shifts that end on the next day (overnight).

---

## 2. Goals & Use Cases

### 2.1 Goals

Allow a user to:
- Paste a JSON shift plan
- Add it to the local save (no backend)
- Browse shifts per day
- Clearly see if a shift runs into the next day

### 2.2 Primary Use Cases

1. **View today's shift**
   - User opens the app and sees:
     - Current date & weekday
     - Any shift(s) for this day
     - If the shift spans into the next day, this is clearly indicated
     - If last days shift spans into the current day, this is clearly indicated

2. **Navigate to other days**
   - User clicks **Next day** or **Previous day** to see shifts for other dates in the JSON

3. **Edit shift plan**
   - User opens **Settings**
   - Sees an AI prompt explaining how to convert a shift plan into JSON
   - Pastes the JSON in a text area
   - Clicks **Save** add it to the currently saved shifts and persist it to `localStorage`

---

## 3. User Stories

1. As a user, I want to see the shift for the current date when I open the app so I immediately know my working hours today.
2. As a user, I want to move to the previous or next day to check shifts for other dates.
3. As a user, I want to see if a shift today actually ends tomorrow so I don't misunderstand an overnight shift.
4. As a user, I want to see when a shift starting yesterday ends today.
5. As a user, I want a simple settings screen where I can paste a JSON shift plan and expand the saved shifts locally.
5. As a user, I want to paste a new shift plan for existing dates to override the shifts for those dates that are already present.
6. As a user, I want the app to work offline and remember my shift plan between sessions.
6. As a user, I want the app to be displayed correctly on mobile.
6. As a user, I want the shift to be displayed in a pleasant color based on the shift_type (if present).

---

## 4. Scope & Assumptions

### In Scope

- Single user, single shift plan stored in `localStorage`
- One or more shifts per day (each JSON entry with that `day` is one shift)
  - Data with a single entry per day remains fully supported (backwards compatible)
  - If both `start_time` and `end_time` are `null`, the entry is treated as "no shift"
- Navigation by calendar day (not by index in the JSON array)

### Out of Scope (v1)

- Timezone handling beyond the browser's local time
- User authentication

### Assumptions

- JSON data is always **ISO date** (`YYYY-MM-DD`) and **HH:MM** 24h time format
- When `end_time < start_time`, the end time is assumed to be on the next day
- Days with all `null` fields are "no shift" days
- Days with start_time `null` but end time set are assumed to start at 00:00.
- Days with end_time `null` but start_time set are assumed to end at 23:59.

---

## 5. Data Model

### 5.1 JSON Input Format (required)

```json
{
  "shifts": [
    {"day": "2026-01-01", "shift_type": "1",   "start_time": "08:30", "end_time": "17:00"},
    {"day": "2026-01-02", "shift_type": "ABC", "start_time": "22:00", "end_time": "07:00"},
    {"day": "2026-01-03", "shift_type": null,  "start_time": null,    "end_time": null}
  ]
}
```

**Fields:**
- `day`: string, `YYYY-MM-DD`, unique per entry
- `shift_type`: string or `null`
- `start_time`: 24h `HH:MM` or `null`
- `end_time`: 24h `HH:MM` or `null`

### 5.2 Internal Representation

- Store the **JSON string** in the same format in `localStorage` under a fixed key, e.g. `shiftVisualizerData`
- On load/parse, build an in-memory map:
  - `shiftsByDate: { [day: string]: { day, shift_type, start_time, end_time } }`

---

## 6. Core Functional Requirements

### 6.1 Initial Load

1. On app load:
   - Read JSON string from `localStorage`
   - If present and valid:
     - Parse and build `shiftsByDate`
   - If missing or invalid:
     - Show a "No data / please configure shifts in Settings" message in the main view
2. Determine today's date (local browser date, `YYYY-MM-DD`)
3. Set the "current view date" to today

### 6.2 Main View (Shift Visualization)

**Elements:**

- **Current Date / Weekday**
  - Display format example: `Tue, 6 Jan 2026` (localization can be simple)
  - Buttons:
    - **Previous day**: decrements the current view date by 1 day
    - **Next day**: increments the current view date by 1 day

- **Previous Day's Shift Ending Today (End time)**
  - Label: e.g. `Yesterday's shift end (if overnight)`
  - Logic:
    - Find the entry for `viewDate - 1 day`
    - If that entry has a valid shift:
      - If its `end_time < start_time` → it ends on `viewDate`
      - Display: `End time: HH:MM`
    - Otherwise show:
      - Either nothing, or a "No overnight shift ending today" placeholder (define in UX)

- **Today's Shift**
  - Fields for the **view date**:
    - **Start Time**
      - Display `start_time` if non-null, else "No shift"
    - **End Time**
      - If `start_time` and `end_time` are non-null:
        - Compare times:
          - If `end_time >= start_time`:
            - Display `End time: HH:MM`
          - If `end_time < start_time`:
            - Display `End time: HH:MM (tomorrow)`
    - **Shift Type**
      - Show `shift_type` (if not null), e.g. `Shift type: ABC`
  - If all fields are null or date doesn't exist in data:
    - Display "No shift scheduled for this day."

- **Button "Settings"**
  - Visible on all screens (either as header button or footer button)
  - On click: navigate to Settings view

### 6.3 Day Navigation Logic

- The "current view date" is a true calendar date
- `Previous day` → `viewDate = viewDate - 1 day`
- `Next day` → `viewDate = viewDate + 1 day`
- Shifts for that date are looked up by exact `YYYY-MM-DD` key
- The app does not limit navigation to dates present in JSON; if there's no entry, it shows "No shift"

### 6.4 Settings View

**Elements:**

1. **Readonly Textarea: AI Prompt**
   - Contains a predefined prompt text on how to convert a shift plan into the required JSON format
   - Requirements:
     - Read-only
     - Selectable to copy
   - Example content (to be finalized):
     - "Convert the following shift plan into JSON with schema: { \"shifts\": [ { \"day\": \"YYYY-MM-DD\", \"shift_type\": \"string or null\", \"start_time\": \"HH:MM or null\", \"end_time\": \"HH:MM or null\" } ] } …"

2. **JSON Input Textarea**
   - Multi-line text area where user can paste/edit the JSON
   - Should display:
     - The current persisted JSON from `localStorage` if available, formatted as JSON string
     - If no data is saved yet:
       - Show a sample JSON (matching the required structure) or leave empty with a placeholder text

3. **Save Button**
   - On click:
     - Validate the JSON:
       - Check it parses successfully
       - Ensure it has a top-level `shifts` array
       - Validate each entry's required fields and types in a basic way (e.g. presence of `day` string; other fields may be more lax)
     - If invalid:
       - Show an error message (e.g. below textarea)
       - Do not overwrite `localStorage`
     - If valid:
       - expand the current state with the new shifts, override shifts of existing days (all existing shifts of a day present in the new data are replaced by the new data's shifts for that day)
       - Store the JSON string into `localStorage`
       - Rebuild in-memory `shiftsByDate`
       - Show a small success message (e.g. "Saved successfully")

4. **Navigation**
   - Provide a back button / link to return to the main view

---

## 7. Error Handling & Edge Cases

- **Invalid JSON**:
  - Show clear error message ("Invalid JSON: [reason]" if possible)
  - Keep old data intact

- **JSON without `shifts` array**:
  - Treat as invalid; show error

- **Entries with partial nulls**:
  - If `day` is invalid
    - discard entry
  - If shift type is null
    - Treat as shift type "null"
  - If start_time is null and end_time is null
    - Treat as **no shift** for that day (display "No shift")
  - If start_time is null and end_time is set 
    - Treat as start_time "00:00"
  - If end_time is null and start_time is set 
    - Treat as end_time "23:59"

- **End Time Before Start Time**:
  - Always interpreted as ending the **next day**
  - Main view:
    - For the day **of the shift**:
      - Show "End time: HH:MM (tomorrow)"
    - For the **next day**:
      - Under "Yesterday's shift end" show `HH:MM`

- **No data at all**:
  - Main view shows a clear message: "No shift data found. Please go to Settings to paste your JSON shift plan."

- **localStorage unavailable** (very rare scenarios or blocked):
  - App should handle errors gracefully:
    - Show info: "Could not access local storage. Data will not persist."
    - Operate in memory only for this session

---

## 8. Non-Functional Requirements

- **Technology:**
  - Vanilla JavaScript (ES6+), no frameworks like React/Vue/Angular
  - Basic HTML + CSS

- **Performance:**
  - Must load and render within 1 second on a modern browser for typical shift JSON (hundreds of entries at most)

- **Compatibility:**
  - Support latest versions of Chrome, Firefox, Edge, Safari

- **Security & Privacy:**
  - All data remains in the browser (`localStorage` only)
  - No network calls required

- **Offline:**
  - App should work fully offline once loaded (as it's purely client-side and uses `localStorage`)

---

## 9. UX / UI Sketch (Textual)

### Main View (example)

```
[ < Previous day ]  Tue, 6 Jan 2026  [ Next day > ]

Yesterday's shift end (if overnight):
  End time: 07:00
  (only if yesterday's shift ended today)

Today:
  Shift type: ABC
  Start time: 22:00
  End time:   07:00 (tomorrow)

[ Settings ]
```

### No shift example

```
Today:
  No shift scheduled for this day.
```

### Settings View (example)

```
AI Prompt (read-only):
[ Convert your shift plan into the following JSON structure:
  { "shifts": [ ... ] } ... ]

Shift JSON:
[ { "shifts": [...] } ]  (editable textarea with full JSON)

[ Save ]

[ Back ]
```

---

## 10. Acceptance Criteria (Summary)

1. On first load with no data, the main view shows a message guiding the user to Settings.

2. User can paste the example JSON in Settings, click Save, and:
   - No error is shown
   - Refreshing the page keeps the data

3. For a shift with `start_time: "22:00"` and `end_time: "07:00"`:
   - On the shift's date: end time is shown with the "(tomorrow)" marker
   - On the next date: yesterday's shift end is shown as `07:00`

4. For a day with all null values or missing date entry:
   - The main view clearly shows "No shift" or equivalent

5. Previous and next day buttons correctly adjust the viewed date and show appropriate shifts.

6. Invalid JSON in Settings shows an error and does not overwrite valid existing data.



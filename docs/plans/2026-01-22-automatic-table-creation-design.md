# Automatic Table Creation Design

**Date:** 2026-01-22
**Feature:** Automatic table creation in setup wizard Step 3
**Status:** Approved for Implementation

## Overview

Enhance the setup wizard's database setup step (Step 3) to automatically detect if the `linkedin_notes` table exists and offer intelligent options based on the current state, while maintaining transparency by showing users the exact SQL that will be executed.

## User Experience Goals

- **Transparency and Control**: Always show users what SQL will be executed
- **Intelligent Detection**: Check existing table structure automatically
- **Friendly Messaging**: Avoid making users feel they did something wrong
- **Error Recovery**: Provide multiple paths forward when things fail

## Design

### Flow Overview

**Step 3 becomes an intelligent setup step with three phases:**

1. **Detection Phase** (automatic on page load):
   - Query `information_schema.columns` to check if `linkedin_notes` table exists
   - Verify it has required columns (`profile_url`, `note_content`, `last_modified`)
   - Show loading spinner during detection

2. **Decision Phase** (based on detection):
   - **If table exists with required columns**:
     - Message: "✓ Table 'linkedin_notes' found with required structure"
     - Two buttons: "Use Existing Table" | "Drop & Recreate Table (will delete data)"
   - **If table doesn't exist**:
     - Message: "I need to create the table 'linkedin_notes'"
     - One button: "Create Table"

3. **Transparency Phase** (always shown):
   - Display the exact SQL that will be executed in a code block
   - For drop-recreate: show both DROP and CREATE statements
   - Keep the existing "Copy" button for manual fallback

4. **Error Handling**:
   - If SQL execution fails: Show error message + Manual instructions + Retry button
   - Gives users three ways forward: fix and retry, copy SQL and do manually, or get help

### Technical Implementation

#### Detection Query

```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'linkedin_notes'
  AND column_name IN ('profile_url', 'note_content', 'last_modified')
ORDER BY column_name;
```

**Validation Logic:**
- If 3 rows returned with matching column names → Table exists with required columns
- If 0 rows returned → Table doesn't exist
- If 1-2 rows returned → Table exists but incomplete (treat as "doesn't exist", user can drop-recreate)

#### SQL Execution

**For Create:**
```sql
CREATE TABLE linkedin_notes (
  profile_url TEXT PRIMARY KEY,
  note_content TEXT,
  last_modified TIMESTAMP DEFAULT NOW()
);
```

**For Drop & Recreate:**
```sql
DROP TABLE IF EXISTS linkedin_notes;
CREATE TABLE linkedin_notes (
  profile_url TEXT PRIMARY KEY,
  note_content TEXT,
  last_modified TIMESTAMP DEFAULT NOW()
);
```

**Execution Method:**
Use Supabase client's direct query execution (via REST API or `.rpc()` if available with anon key permissions).

### UI Changes

**Step 3 HTML Structure (new):**

```html
<div id="step-database" class="step">
  <h1>Setup Database Table</h1>

  <!-- Loading state -->
  <div id="table-detection-loading" class="status info">
    <span>Checking for existing table...</span>
  </div>

  <!-- Detection result message -->
  <div id="table-status-message"></div>

  <!-- SQL display (always visible) -->
  <div class="code-block">
    <pre id="sql-script">[SQL will be shown here]</pre>
    <button id="btn-copy-sql" class="copy-btn">Copy</button>
  </div>

  <!-- Action buttons (dynamic based on detection) -->
  <div id="table-action-buttons" class="button-group">
    <!-- Buttons inserted dynamically -->
  </div>

  <!-- Error state (if SQL execution fails) -->
  <div id="table-error" class="status error hidden">
    <span class="error-message"></span>
  </div>

  <!-- Manual instructions (shown on error) -->
  <div id="manual-instructions" class="hidden">
    <h3>Manual Setup (if automatic creation failed)</h3>
    <ol>
      <li>Go to your Supabase project</li>
      <li>Click "SQL Editor" in the left sidebar</li>
      <li>Click "New Query"</li>
      <li>Paste the SQL above</li>
      <li>Click "Run"</li>
    </ol>
  </div>

  <!-- Navigation -->
  <div class="button-group">
    <button id="btn-back-supabase" class="secondary">Back</button>
    <button id="btn-finish" class="primary" disabled>Finish Setup</button>
  </div>
</div>
```

### JavaScript Functions (new/modified)

**New Functions:**

1. `async detectTable()` - Query information_schema and return status
2. `showTableOptions(exists)` - Render appropriate buttons and message
3. `async createTable(dropFirst)` - Execute CREATE or DROP+CREATE
4. `handleTableCreationError(error)` - Show error + manual instructions + retry

**Modified Functions:**

1. `showStep(stepIndex)` - Add table detection when showing step 3
2. Update button event listeners for new action buttons

### Error Scenarios

| Error | User Sees | Options Available |
|-------|-----------|-------------------|
| Permission denied | "Error: Permission denied. Your API key may not have table creation rights." | Manual instructions + Retry + Copy SQL |
| Network error | "Error: Connection failed. Please check your internet." | Retry + Copy SQL |
| SQL syntax error | "Error: [SQL error message]" | Manual instructions + Retry + Copy SQL |
| Unknown error | "Error: [error message]" | Manual instructions + Retry + Copy SQL |

### Success Flow

1. User completes Step 2 (credentials verified)
2. Click "Next" → Step 3 loads
3. Detection runs automatically (2-3 second check)
4. **Scenario A - No table exists:**
   - Message: "I need to create the table 'linkedin_notes'"
   - Shows CREATE TABLE SQL
   - Button: "Create Table"
   - User clicks → Table created → "Finish Setup" enabled
5. **Scenario B - Table exists:**
   - Message: "✓ Table 'linkedin_notes' found with required structure"
   - Shows current table structure info
   - Buttons: "Use Existing Table" | "Drop & Recreate Table (will delete data)"
   - User clicks "Use Existing Table" → "Finish Setup" enabled
   - OR user clicks "Drop & Recreate" → Shows DROP+CREATE SQL → Executes → "Finish Setup" enabled

## Implementation Checklist

- [ ] Update `setup/setup.html` with new structure
- [ ] Add `detectTable()` function to check table existence
- [ ] Add `createTable(dropFirst)` function to execute SQL
- [ ] Add `showTableOptions(exists)` to render dynamic UI
- [ ] Add `handleTableCreationError(error)` for error handling
- [ ] Update CSS for new states (loading, error, success)
- [ ] Test with: no table, existing correct table, existing incomplete table
- [ ] Test error scenarios: network failure, permission denied
- [ ] Update setup flow to enable "Finish Setup" after successful table setup

## Out of Scope

- Row Level Security (RLS) configuration - users can set this up manually if needed
- Table migration/schema updates - if structure changes, users handle manually
- Multiple table creation - only handles the single `linkedin_notes` table
- Custom table names - always uses `linkedin_notes` (hardcoded)

## Success Metrics

- Users can complete setup without leaving the extension
- Transparent: SQL is always visible before execution
- Flexible: Works whether table exists or not
- Recoverable: Multiple paths forward on errors

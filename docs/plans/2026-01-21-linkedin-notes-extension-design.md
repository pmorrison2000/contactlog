# LinkedIn Notes Extension - Design Document

**Date:** 2026-01-21
**Status:** Approved for Implementation

## Overview

A Firefox extension that allows users to attach rich text notes to LinkedIn connections, with cloud sync across desktop and mobile devices using Supabase as the backend.

## Target Users

Power networkers who manage thousands of LinkedIn connections and need to maintain detailed notes about each person. Users will primarily be on desktop (macOS) and mobile (Android Firefox).

## Core Requirements

- Rich text notes attached to LinkedIn profile pages
- Cross-device sync (macOS desktop + Android mobile)
- Support for thousands of connections with large notes
- Simple setup with user-owned data storage
- Works reliably even as LinkedIn's UI changes

## High-Level Architecture

### Components

1. **Popup UI** - Main interface with two tabs:
   - "Current Profile" tab: Rich text editor for the LinkedIn profile being viewed
   - "Search Notes" tab: Search across all notes to find connections

2. **Supabase Backend** - User-owned cloud database:
   - Each user creates their own free Supabase project
   - Single table: `linkedin_notes` with profile URL, note content, timestamp
   - Handles sync, security, and cross-device access automatically

3. **Settings/Setup Page** - One-time configuration wizard:
   - Walks through creating Supabase account and project
   - Provides SQL to create the notes table
   - Stores Supabase credentials in extension storage

### Data Flow

1. User opens LinkedIn profile → clicks extension icon
2. Extension extracts profile identifier from URL (e.g., "johndoe" from linkedin.com/in/johndoe)
3. Queries Supabase for existing note or creates new one
4. User edits in rich text editor → auto-saves to Supabase every 2 seconds
5. Search tab queries all notes and displays matching results

## UI Design Details

### Current Profile Tab

**When on a LinkedIn profile:**
- Header: Profile name + sync status indicator ("Synced ✓" / "Saving..." / "Error")
- Rich text editor: 400px wide × 300px tall
- Toolbar: Bold, Italic, Underline, Bullet List, Numbered List, Link
- Auto-save: 2 seconds after user stops typing

**When NOT on a profile:**
- Friendly message: "Navigate to a LinkedIn profile to take notes"

### Search Notes Tab

- Search box at top
- Debounced search (500ms delay) as user types
- Results list: Profile name, matching snippet (highlighted), timestamp
- Click result opens LinkedIn profile in current/new tab
- Client-side search for MVP (fetch all notes, filter in JavaScript)

### Error Handling

- User-facing: Red banner with friendly message
- Developer-facing: Full error details in browser console:
  - Supabase error code and message
  - Failed API endpoint
  - Request/response details (sanitized)
  - Timestamp

## Technical Implementation

### Extension Manifest (v3)

**Permissions:**
- `storage` - Save Supabase API keys locally
- `activeTab` - Read current tab URL
- `tabs` - Open LinkedIn profiles from search results

**Host Permissions:**
- `*://*.linkedin.com/*` - Detect LinkedIn pages

**Files:**
- `popup.html` - Main popup interface
- `setup.html` - Configuration wizard

### LinkedIn Profile Extraction

- Parse URL with regex: `/linkedin\.com\/in\/([^/?]+)/`
- Extract profile slug as unique identifier
- Handle edge cases: company pages, job postings, feed → show "not a profile page"

### Rich Text Editor

- **Library:** Quill.js (23KB gzipped, mobile-friendly)
- **Toolbar:** Minimal - bold, italic, underline, list, link
- **Storage Format:** HTML (Quill's default)
- **Auto-save:** Debounce 2 seconds after last keystroke
- **Status Indicator:** "Saved ✓" (green), "Saving..." (blue), "Error" (red)

### Supabase Integration

- **Library:** `@supabase/supabase-js`
- **Initialization:** User's project URL + anon key from extension storage
- **Operations:**
  - `upsert` for saves
  - `select` for loading
  - `ilike` for search
- **Security:** Row Level Security not needed (each user has own project)

### Database Schema

```sql
CREATE TABLE linkedin_notes (
  profile_url TEXT PRIMARY KEY,
  note_content TEXT,
  last_modified TIMESTAMP DEFAULT NOW()
);
```

## Setup Wizard Flow

### Step 1: Welcome
- Explanation of how the extension works
- Benefits: Own your data, cross-device sync, free tier
- "Get Started" button

### Step 2: Create Supabase Project
- Instructions with link to supabase.com
- Steps: Sign up → Create project → Copy credentials
- Input fields: Project URL, Anon Key
- "Test Connection" button

### Step 3: Database Setup
- Provides SQL script in copy-able code block
- Instructions: SQL Editor → Paste → Run
- Optional: Test by creating dummy note

### Step 4: Done
- Success message
- Button to close and start using extension
- Link to re-open settings later

### Settings Access
- Right-click extension → "Extension Settings" → Opens setup with pre-filled credentials

## Cross-Device Sync & Mobile

### Sync Strategy

- Automatic via Supabase cloud database
- No conflict resolution (last write wins)
- Each device reads/writes directly to Supabase

### Mobile Firefox Support

- Responsive CSS for smaller screens
- Vertical toolbar layout on mobile
- Touch-friendly buttons (44px minimum tap targets)
- Works with on-screen keyboard

### Performance

- Initial load: ~100-300ms Supabase query
- Show loading spinner while fetching
- Cache current note in memory during session
- No complex caching needed

### Data Limits

- Supabase free tier: 500MB database, 2GB bandwidth/month
- Estimate: ~5KB per note average
- 10,000 notes = ~50MB (well within limits)
- Typical bandwidth usage should stay under 2GB/month

## Security

### Current Security Model

- **API Key Storage:** Browser's encrypted extension storage
- **Anon Key Usage:** Safe for client-side (Supabase's design)
- **No RLS Initially:** Each user has own project, already isolated
- **HTTPS:** All Supabase traffic encrypted
- **No Sensitive Data:** Only reads public profile URLs

### Future Extensibility

**Data Layer Abstraction:**
- Create `NotesService` interface with methods: `saveNote()`, `loadNote()`, `searchNotes()`
- Current: `SupabaseNotesService` (direct to user's Supabase)
- Future: `HostedNotesService` (your centralized auth service)

**Configuration Structure:**
```javascript
{
  storageMode: "user-supabase", // future: "hosted"
  supabaseUrl: "...",
  supabaseKey: "..."
}
```

This enables version 2.0 to offer hosted option while supporting existing users.

## Key Design Decisions

1. **Browser popup over embedded UI** - More reliable, survives LinkedIn UI changes
2. **Supabase over Firebase** - Better for text-heavy data, easier self-hosting later
3. **User-owned database for MVP** - Simpler than hosted service, users own data
4. **No offline support** - Users won't be offline while browsing LinkedIn
5. **No disconnection handling** - Users rarely prune connections, orphaned notes acceptable
6. **Client-side search** - Simpler for MVP, can optimize later
7. **Last-write-wins sync** - No conflict resolution needed for personal notes
8. **Rich text with auto-save** - Professional feel, avoids accidental data loss

## Success Metrics

- Users can reliably save and retrieve notes across devices
- Setup wizard completion rate is high (users successfully configure Supabase)
- Performance is acceptable (note loads in under 500ms)
- Works on both desktop macOS and Android Firefox

## Out of Scope (For Now)

- Offline editing support
- Note history/versioning
- Note sharing between users
- Advanced search (tags, filters, date ranges)
- Note templates
- Bulk import/export
- Browser sync conflict resolution
- Support for browsers other than Firefox

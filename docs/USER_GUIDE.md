# LinkedIn Notes - User Guide

## Getting Started

### 1. Install the Extension

Download and install the extension from the Firefox Add-ons store or from a release file.

### 2. Create Supabase Account

1. Go to [supabase.com](https://supabase.com)
2. Click "Start your project"
3. Sign up with GitHub, Google, or email
4. Create a new project:
   - Choose a name (e.g., "linkedin-notes")
   - Set a database password (save this!)
   - Choose a region close to you
   - Click "Create new project"

### 3. Get Your API Credentials

1. In your Supabase project, click "Settings" (gear icon)
2. Go to "API" section
3. Copy two values:
   - **Project URL** (looks like `https://xxxxx.supabase.co`)
   - **anon/public key** (long string starting with `eyJhbGc...`)

### 4. Run the Setup Wizard

1. Click the LinkedIn Notes extension icon
2. Click "Get Started"
3. Paste your Project URL and anon key
4. Click "Test Connection"
5. If successful, click "Next"

### 5. Create Database Table

1. The extension will automatically check if the table exists
2. **If table doesn't exist:**
   - Click "Create Table" button
   - The extension will show you the SQL to run
   - Copy the SQL and run it in Supabase SQL Editor (SQL Editor → New Query → Paste → Run)
   - Click "I've run the SQL - Verify Table" to confirm
3. **If table exists:**
   - Click "Use Existing Table" to proceed
   - Or click "Drop & Recreate" if you want to start fresh (⚠️ deletes all data)
4. Click "Finish Setup"

Done! You're ready to take notes.

## Taking Notes

### On a Profile

1. Navigate to any LinkedIn profile (e.g., `linkedin.com/in/someone`)
2. Click the LinkedIn Notes extension icon
3. The popup shows the person's name and a rich text editor
4. Start typing - notes auto-save every 2 seconds
5. Use the toolbar for formatting:
   - **B** for bold
   - *I* for italic
   - U for underline
   - Lists (ordered or bullet points)
   - Add links

### Sync Status

Watch the sync indicator in the top-right:
- 🟢 "Synced" - Your note is saved
- 🔵 "Saving..." - Currently saving
- 🔴 "Error" - Something went wrong (check console)

## Searching Notes

1. Click the extension icon (can be on any page)
2. Click the "Search Notes" tab
3. Type your search query
4. Results appear as you type (debounced 500ms)
5. Click any result to open that person's LinkedIn profile

## Troubleshooting

### "Connection error" when saving

**Check:**
1. Is your internet working?
2. Go to Supabase project - is it running (not paused)?
3. Open browser console (F12) for detailed error
4. Check if API key is still valid (Settings → API)

### "Table not found" error

**Fix:**
1. Go to Supabase SQL Editor
2. Run: `SELECT * FROM linkedin_notes LIMIT 1;`
3. If error, re-run the CREATE TABLE script from setup wizard

### Notes not syncing between devices

**Check:**
1. Both devices using the same Supabase credentials?
2. Go to extension settings (right-click icon → Extension Settings)
3. Verify Project URL and key are correct
4. Try clicking "Test Connection"

### Profile name shows as ID instead of name

This is normal if:
- LinkedIn's page structure changed (extension will still work)
- Content script didn't load in time (refresh page)

Notes are still saved correctly - the name is just cosmetic.

## Privacy & Security

### What data is stored?

- LinkedIn profile URL (e.g., "johndoe")
- Your note content (HTML)
- Last modified timestamp

### Where is data stored?

In YOUR Supabase database. Nobody else has access.

### Can others see my notes?

No. Each user has their own Supabase project. Your notes are private.

### What if I delete my Supabase project?

All notes are permanently deleted. Export first if needed:
1. Go to Supabase SQL Editor
2. Run: `SELECT * FROM linkedin_notes;`
3. Click "Download as CSV"

## Tips & Tricks

### Mobile Usage

The extension works on Firefox for Android:
1. Install Firefox (not Chrome - this is Firefox-only)
2. Install the extension
3. Use the same Supabase credentials as desktop
4. Notes sync automatically

### Organizing Notes

Since there's no tagging system, use consistent formatting:
- Start notes with categories: `[Client]`, `[Prospect]`, `[Colleague]`
- Use bullets for key facts
- Add dates for interactions
- Search will find these keywords

### Bulk Export

To export all notes:
1. Go to Supabase SQL Editor
2. Run: `SELECT * FROM linkedin_notes ORDER BY last_modified DESC;`
3. Download as CSV or JSON

### Performance

- Free tier supports thousands of notes
- Search might slow down with 10,000+ notes (client-side search)
- Consider upgrading to Supabase Pro for full-text search if needed

## Support

For issues or questions:
1. Check browser console (F12) for error details
2. Check Supabase project logs (Logs → API Logs)
3. Open an issue on GitHub with:
   - Error message from console
   - Steps to reproduce
   - Browser version

## Advanced: Self-Hosting

Want even more control? Supabase is open source:
1. Follow [Supabase self-hosting guide](https://supabase.com/docs/guides/self-hosting)
2. Use your self-hosted URL in the extension setup
3. Everything works the same way

# ContactLog Extension

A Firefox extension that lets you take rich text notes on your LinkedIn™ connections, with automatic cross-device sync via Supabase.

## Features

- 📝 Rich text notes with formatting (bold, italic, lists, links)
- 🔄 Automatic sync across desktop and mobile Firefox
- 🔍 Search across all your notes
- 🔒 You own your data (stored in your own Supabase database)
- 🆓 Free to use (Supabase free tier is very generous)
- 🚫 Not affiliated with LinkedIn in any way

## Installation

### From Release

1. Download the latest `.xpi` file from [Releases](releases)
2. Open Firefox
3. Go to `about:addons`
4. Click the gear icon → "Install Add-on From File"
5. Select the downloaded `.xpi` file

### From Source

```bash
git clone <repo-url>
cd contactlog
npm install
npm run build
```

Then load the extension from `about:debugging` → "Load Temporary Add-on" → select `manifest.json`

## Setup

1. Install the extension
2. Click the extension icon and follow the setup wizard
3. Create a free Supabase account at [supabase.com](https://supabase.com)
4. Copy your project URL and API key
5. Run the provided SQL to create the notes table
6. Done! Navigate to any LinkedIn profile and start taking notes

See [User Guide](docs/USER_GUIDE.md) for detailed instructions.

## Development

```bash
# Install dependencies
npm install

# Run in Firefox for testing
npm run start

# Build for distribution
npm run build

# Run tests
open tests/linkedin.test.html
open tests/notes-service.test.html
```

## Tech Stack

- Firefox Extension (Manifest v3)
- Quill.js for rich text editing
- Supabase for cloud storage
- Vanilla JavaScript (no framework)

## Project Structure

```
├── manifest.json           # Extension configuration
├── popup/                  # Main popup interface
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── setup/                  # Setup wizard
│   ├── setup.html
│   ├── setup.css
│   └── setup.js
├── content/                # Content scripts
│   └── extract-profile.js
├── services/               # Business logic
│   └── notes-service.js
├── utils/                  # Utilities
│   └── linkedin.js
├── icons/                  # Extension icons
└── tests/                  # Test files
```

## Privacy

- Your notes are stored in YOUR Supabase database
- No data is sent to any third-party servers (except Supabase, which you control)
- Extension only reads LinkedIn profile URLs, not credentials or private data
- All communication with Supabase is encrypted (HTTPS)

## License

MIT

## Contributing

Issues and pull requests welcome!

import { SupabaseNotesService } from '../services/notes-service.js';
import { extractProfileId, isLinkedInProfile } from '../utils/linkedin.js';

// UI State
const State = {
  NOT_CONFIGURED: 'not-configured',
  NOT_PROFILE: 'not-profile',
  MAIN: 'main'
};

// UI Elements
const notConfigured = document.getElementById('not-configured');
const notProfile = document.getElementById('not-profile');
const mainInterface = document.getElementById('main-interface');

const btnOpenSetup = document.getElementById('btn-open-setup');
const btnErrorSetup = document.getElementById('btn-error-setup');
const btnSettings = document.getElementById('btn-settings');
const tabCurrent = document.getElementById('tab-current');
const tabSearch = document.getElementById('tab-search');
const panelCurrent = document.getElementById('panel-current');
const panelSearch = document.getElementById('panel-search');

const profileName = document.getElementById('profile-name');
const syncStatus = document.getElementById('sync-status');
const errorBanner = document.getElementById('error-banner');
const editorContainer = document.getElementById('editor-container');
const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');

// Global state
let notesService = null;
let quillEditor = null;
let currentProfileId = null;
let currentTab = 'current';
let saveTimeout = null;

// Initialize
async function init() {
  // Get current tab FIRST to check if we're on LinkedIn
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const currentUrl = tabs[0]?.url;

  if (!currentUrl || !isLinkedInProfile(currentUrl)) {
    showState(State.NOT_PROFILE);
    return;
  }

  // Only check config if we're on a LinkedIn profile
  const config = await browser.storage.local.get(['supabaseUrl', 'supabaseKey']);

  if (!config.supabaseUrl || !config.supabaseKey) {
    showState(State.NOT_CONFIGURED);
    return;
  }

  // Initialize notes service
  try {
    notesService = new SupabaseNotesService({
      url: config.supabaseUrl,
      key: config.supabaseKey
    });
  } catch (e) {
    console.error('Failed to initialize notes service:', e);
    showState(State.NOT_CONFIGURED);
    return;
  }

  currentProfileId = extractProfileId(currentUrl);
  showState(State.MAIN);

  // Initialize editor
  initEditor();

  // Load note
  await loadCurrentNote();

  // Extract profile name from page
  extractProfileName(tabs[0]);
}

// State management
function showState(state) {
  notConfigured.classList.toggle('hidden', state !== State.NOT_CONFIGURED);
  notProfile.classList.toggle('hidden', state !== State.NOT_PROFILE);
  mainInterface.classList.toggle('hidden', state !== State.MAIN);
}

// Tab switching
function switchTab(tab) {
  currentTab = tab;

  tabCurrent.classList.toggle('active', tab === 'current');
  tabSearch.classList.toggle('active', tab === 'search');

  panelCurrent.classList.toggle('active', tab === 'current');
  panelSearch.classList.toggle('active', tab === 'search');

  if (tab === 'search') {
    searchInput.focus();
  }
}

// Initialize Quill editor
function initEditor() {
  quillEditor = new Quill(editorContainer, {
    theme: 'snow',
    placeholder: 'Add notes about this connection...',
    modules: {
      toolbar: [
        ['bold', 'italic', 'underline'],
        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
        ['link']
      ]
    }
  });

  // Auto-save on text change
  quillEditor.on('text-change', () => {
    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }

    setSyncStatus('saving');

    saveTimeout = setTimeout(async () => {
      await saveCurrentNote();
    }, 2000);
  });
}

// Extract profile name from page using content script
async function extractProfileName(tab) {
  try {
    const response = await browser.tabs.sendMessage(tab.id, {
      action: 'getProfileName'
    });

    if (response && response.name) {
      profileName.textContent = response.name;
    } else {
      profileName.textContent = currentProfileId;
    }
  } catch (e) {
    console.error('Failed to extract profile name:', e);
    profileName.textContent = currentProfileId;
  }
}

// Load note for current profile
async function loadCurrentNote() {
  if (!notesService || !currentProfileId) return;

  setSyncStatus('loading');
  hideError();

  const result = await notesService.loadNote(currentProfileId);

  if (result.error) {
    showError(`Failed to load note: ${result.error}`);
    setSyncStatus('error');
    return;
  }

  if (result.content) {
    quillEditor.root.innerHTML = result.content;
  } else {
    quillEditor.setText('');
  }

  setSyncStatus('synced');
}

// Save note for current profile
async function saveCurrentNote() {
  if (!notesService || !currentProfileId) return;

  const content = quillEditor.root.innerHTML;

  const result = await notesService.saveNote(currentProfileId, content);

  if (result.error) {
    showError(`Failed to save note: ${result.error}`);
    setSyncStatus('error');
    return;
  }

  setSyncStatus('synced');
  hideError();
}

// Sync status
function setSyncStatus(status) {
  syncStatus.className = `sync-status ${status}`;

  const statusText = syncStatus.querySelector('.status-text');
  switch (status) {
    case 'loading':
      statusText.textContent = 'Loading...';
      break;
    case 'saving':
      statusText.textContent = 'Saving...';
      break;
    case 'synced':
      statusText.textContent = 'Synced';
      break;
    case 'error':
      statusText.textContent = 'Error';
      break;
  }
}

// Error handling
function showError(message) {
  errorBanner.classList.remove('hidden');
  errorBanner.querySelector('.error-message').textContent = message;
}

function hideError() {
  errorBanner.classList.add('hidden');
}

// Event listeners
btnOpenSetup.addEventListener('click', () => {
  browser.runtime.openOptionsPage();
});

btnErrorSetup.addEventListener('click', () => {
  browser.runtime.openOptionsPage();
});

btnSettings.addEventListener('click', () => {
  browser.runtime.openOptionsPage();
});

tabCurrent.addEventListener('click', () => switchTab('current'));
tabSearch.addEventListener('click', () => switchTab('search'));

// Search functionality
let searchTimeout = null;

async function performSearch(query) {
  if (!query.trim()) {
    searchResults.innerHTML = '<div class="empty-state"><p>Enter a search term to find notes</p></div>';
    return;
  }

  searchResults.innerHTML = '<div class="empty-state"><p>Searching...</p></div>';

  const result = await notesService.searchNotes(query);

  if (result.error) {
    searchResults.innerHTML = `<div class="no-results">Search failed: ${result.error}</div>`;
    console.error('Search error:', result.error);
    return;
  }

  if (result.results.length === 0) {
    searchResults.innerHTML = '<div class="no-results">No notes found</div>';
    return;
  }

  renderSearchResults(result.results, query);
}

function renderSearchResults(results, query) {
  searchResults.innerHTML = '';

  results.forEach(note => {
    const div = document.createElement('div');
    div.className = 'search-result';

    // Extract profile name from URL (could enhance later)
    const profileId = note.profile_url;

    // Create snippet with highlighted search term
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = note.note_content;
    const textContent = tempDiv.textContent || tempDiv.innerText;
    const snippet = createSnippet(textContent, query);

    // Format date
    const date = new Date(note.last_modified);
    const dateStr = date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });

    div.innerHTML = `
      <div class="result-name">${profileId}</div>
      <div class="result-snippet">${snippet}</div>
      <div class="result-date">${dateStr}</div>
    `;

    div.addEventListener('click', () => {
      openLinkedInProfile(profileId);
    });

    searchResults.appendChild(div);
  });
}

function createSnippet(text, query) {
  const maxLength = 120;
  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();

  const index = textLower.indexOf(queryLower);

  if (index === -1) {
    // Query not found in plain text (might be in HTML), just show start
    return text.substring(0, maxLength) + (text.length > maxLength ? '...' : '');
  }

  // Show context around the match
  const start = Math.max(0, index - 40);
  const end = Math.min(text.length, index + query.length + 60);

  let snippet = text.substring(start, end);

  if (start > 0) snippet = '...' + snippet;
  if (end < text.length) snippet = snippet + '...';

  // Highlight the query term
  const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
  snippet = snippet.replace(regex, '<mark>$1</mark>');

  return snippet;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function openLinkedInProfile(profileId) {
  const url = `https://www.linkedin.com/in/${profileId}`;
  browser.tabs.create({ url });
}

// Search input handler
searchInput.addEventListener('input', (e) => {
  const query = e.target.value;

  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }

  searchTimeout = setTimeout(() => {
    performSearch(query);
  }, 500);
});

// Initialize on load
init();

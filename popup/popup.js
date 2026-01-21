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
  // Load configuration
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

  // Get current tab
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const currentUrl = tabs[0]?.url;

  if (!currentUrl || !isLinkedInProfile(currentUrl)) {
    showState(State.NOT_PROFILE);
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

// Extract profile name from page
async function extractProfileName(tab) {
  try {
    const results = await browser.tabs.executeScript(tab.id, {
      code: `
        const h1 = document.querySelector('h1');
        h1 ? h1.textContent.trim() : null;
      `
    });

    if (results && results[0]) {
      profileName.textContent = results[0];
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

tabCurrent.addEventListener('click', () => switchTab('current'));
tabSearch.addEventListener('click', () => switchTab('search'));

// Initialize on load
init();

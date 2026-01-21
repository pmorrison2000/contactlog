import { createClient } from '../node_modules/@supabase/supabase-js/dist/module/index.js';

// Step navigation
const steps = ['welcome', 'supabase', 'database', 'complete'];
let currentStep = 0;

// UI elements
const btnStart = document.getElementById('btn-start');
const btnTestConnection = document.getElementById('btn-test-connection');
const btnNextDatabase = document.getElementById('btn-next-database');
const btnBackSupabase = document.getElementById('btn-back-supabase');
const btnVerifyDatabase = document.getElementById('btn-verify-database');
const btnFinish = document.getElementById('btn-finish');
const btnClose = document.getElementById('btn-close');
const btnCopySql = document.getElementById('btn-copy-sql');

const inputUrl = document.getElementById('supabase-url');
const inputKey = document.getElementById('supabase-key');
const connectionStatus = document.getElementById('connection-status');
const databaseStatus = document.getElementById('database-status');
const sqlScript = document.getElementById('sql-script');

let supabaseClient = null;

// Navigation functions
function showStep(stepIndex) {
  steps.forEach((step, index) => {
    const element = document.getElementById(`step-${step}`);
    element.classList.toggle('active', index === stepIndex);
  });
  currentStep = stepIndex;
}

function showStatus(element, type, message) {
  element.className = `status show ${type}`;
  element.textContent = message;
}

function hideStatus(element) {
  element.className = 'status';
}

// Load existing config
async function loadExistingConfig() {
  const result = await browser.storage.local.get(['supabaseUrl', 'supabaseKey']);
  if (result.supabaseUrl) {
    inputUrl.value = result.supabaseUrl;
  }
  if (result.supabaseKey) {
    inputKey.value = result.supabaseKey;
  }
}

// Test Supabase connection
async function testConnection() {
  const url = inputUrl.value.trim();
  const key = inputKey.value.trim();

  if (!url || !key) {
    showStatus(connectionStatus, 'error', 'Please enter both URL and key');
    return false;
  }

  try {
    btnTestConnection.disabled = true;
    showStatus(connectionStatus, 'info', 'Testing connection...');

    supabaseClient = createClient(url, key);

    // Test by querying (will fail if table doesn't exist yet, that's ok)
    const { error } = await supabaseClient
      .from('linkedin_notes')
      .select('profile_url')
      .limit(1);

    // If error is "relation does not exist", connection is good but table not created
    if (error && error.code === '42P01') {
      showStatus(connectionStatus, 'success', '✓ Connection successful! Ready to create table.');
      btnNextDatabase.disabled = false;
      await saveCredentials(url, key);
      return true;
    }

    // If no error, table already exists
    if (!error) {
      showStatus(connectionStatus, 'success', '✓ Connection successful! Table already exists.');
      btnNextDatabase.disabled = false;
      await saveCredentials(url, key);
      return true;
    }

    // Other errors indicate connection issues
    console.error('Supabase connection error:', error);
    showStatus(connectionStatus, 'error', `Connection failed: ${error.message}`);
    return false;

  } catch (e) {
    console.error('Connection test exception:', e);
    showStatus(connectionStatus, 'error', `Connection failed: ${e.message}`);
    return false;
  } finally {
    btnTestConnection.disabled = false;
  }
}

// Save credentials to storage
async function saveCredentials(url, key) {
  await browser.storage.local.set({
    supabaseUrl: url,
    supabaseKey: key
  });
}

// Verify database table exists
async function verifyDatabase() {
  if (!supabaseClient) {
    const result = await browser.storage.local.get(['supabaseUrl', 'supabaseKey']);
    if (result.supabaseUrl && result.supabaseKey) {
      supabaseClient = createClient(result.supabaseUrl, result.supabaseKey);
    }
  }

  if (!supabaseClient) {
    showStatus(databaseStatus, 'error', 'Please complete previous step first');
    return false;
  }

  try {
    btnVerifyDatabase.disabled = true;
    showStatus(databaseStatus, 'info', 'Verifying database setup...');

    const { error } = await supabaseClient
      .from('linkedin_notes')
      .select('profile_url')
      .limit(1);

    if (error) {
      console.error('Database verification error:', error);
      showStatus(databaseStatus, 'error', `Table not found. Please run the SQL script first. Error: ${error.message}`);
      return false;
    }

    showStatus(databaseStatus, 'success', '✓ Database table verified! You\'re all set.');
    return true;

  } catch (e) {
    console.error('Database verification exception:', e);
    showStatus(databaseStatus, 'error', `Verification failed: ${e.message}`);
    return false;
  } finally {
    btnVerifyDatabase.disabled = false;
  }
}

// Copy SQL to clipboard
async function copySql() {
  try {
    await navigator.clipboard.writeText(sqlScript.textContent);
    btnCopySql.textContent = 'Copied!';
    setTimeout(() => {
      btnCopySql.textContent = 'Copy';
    }, 2000);
  } catch (e) {
    console.error('Copy failed:', e);
  }
}

// Event listeners
btnStart.addEventListener('click', () => showStep(1));
btnTestConnection.addEventListener('click', testConnection);
btnNextDatabase.addEventListener('click', () => showStep(2));
btnBackSupabase.addEventListener('click', () => showStep(1));
btnVerifyDatabase.addEventListener('click', verifyDatabase);
btnCopySql.addEventListener('click', copySql);

btnFinish.addEventListener('click', () => showStep(3));
btnClose.addEventListener('click', () => window.close());

// Enable next button if URL and key are entered
inputUrl.addEventListener('input', () => {
  hideStatus(connectionStatus);
  btnNextDatabase.disabled = true;
});

inputKey.addEventListener('input', () => {
  hideStatus(connectionStatus);
  btnNextDatabase.disabled = true;
});

// Load existing config on startup
loadExistingConfig();

// Supabase loaded from UMD build in setup.html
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

// Detect if linkedin_notes table exists with required columns
async function detectTable() {
  if (!supabaseClient) {
    const result = await browser.storage.local.get(['supabaseUrl', 'supabaseKey']);
    if (result.supabaseUrl && result.supabaseKey) {
      supabaseClient = window.supabase.createClient(result.supabaseUrl, result.supabaseKey);
    }
  }

  if (!supabaseClient) {
    return { exists: false, error: 'Supabase client not initialized' };
  }

  try {
    // Query information_schema to check for required columns
    const { data, error } = await supabaseClient
      .from('information_schema.columns')
      .select('column_name')
      .eq('table_schema', 'public')
      .eq('table_name', 'linkedin_notes')
      .in('column_name', ['profile_url', 'note_content', 'last_modified']);

    if (error) {
      console.error('Table detection error:', error);
      return { exists: false, error: error.message };
    }

    // Check if all 3 required columns exist
    const foundColumns = data.map(row => row.column_name);
    const hasAllColumns = ['profile_url', 'note_content', 'last_modified']
      .every(col => foundColumns.includes(col));

    return {
      exists: hasAllColumns && foundColumns.length >= 3,
      error: null
    };
  } catch (e) {
    console.error('Table detection exception:', e);
    return { exists: false, error: e.message };
  }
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

    supabaseClient = window.supabase.createClient(url, key);

    // Test connection by making a simple request to the REST API
    // We just need to verify credentials work, don't care about table existence yet
    const response = await fetch(`${url}/rest/v1/`, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`
      }
    });

    // Any response (even 404) means the connection works
    // Only network errors or auth errors would fail here
    if (response.status === 401 || response.status === 403) {
      showStatus(connectionStatus, 'error', 'Invalid credentials - please check your URL and key');
      return false;
    }

    // Connection successful!
    showStatus(connectionStatus, 'success', '✓ Connection successful! Credentials verified.');
    btnNextDatabase.disabled = false;
    await saveCredentials(url, key);
    return true;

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
      supabaseClient = window.supabase.createClient(result.supabaseUrl, result.supabaseKey);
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

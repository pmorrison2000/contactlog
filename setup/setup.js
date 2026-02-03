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

  // Load existing credentials when entering Supabase step
  if (stepIndex === 1) { // Step 2 (supabase) is index 1
    loadExistingConfig();
  }

  // Trigger table detection when entering database step
  if (stepIndex === 2) { // Step 3 (database) is index 2
    runTableDetection();
  }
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
    // Try to select the required columns from linkedin_notes table
    // This will succeed if table exists with correct columns, fail otherwise
    const { data, error } = await supabaseClient
      .from('linkedin_notes')
      .select('profile_url, note_content, last_modified')
      .limit(0); // Don't return any rows, just validate structure

    if (error) {
      console.error('Table detection error:', error);
      // Table doesn't exist or columns are missing - either way, needs to be created
      return { exists: false, error: null };
    }

    // Success - table exists with all required columns
    return { exists: true, error: null };
  } catch (e) {
    console.error('Table detection exception:', e);
    // Any exception means table doesn't exist or has wrong structure
    return { exists: false, error: null };
  }
}

// Create or recreate the linkedin_notes table
async function createTable(dropFirst = false) {
  if (!supabaseClient) {
    return { success: false, error: 'Supabase client not initialized' };
  }

  try {
    // Build SQL
    let sql = '';
    if (dropFirst) {
      sql = `DROP TABLE IF EXISTS linkedin_notes;
CREATE TABLE linkedin_notes (
  profile_url TEXT PRIMARY KEY,
  note_content TEXT,
  last_modified TIMESTAMP DEFAULT NOW()
);`;
    } else {
      sql = `CREATE TABLE linkedin_notes (
  profile_url TEXT PRIMARY KEY,
  note_content TEXT,
  last_modified TIMESTAMP DEFAULT NOW()
);`;
    }

    // Get Supabase credentials from client
    const config = await browser.storage.local.get(['supabaseUrl', 'supabaseKey']);

    // Execute SQL via Supabase SQL endpoint (requires service_role key)
    // Since we only have anon key, we cannot execute DDL statements directly
    // Return error with SQL for manual execution
    return {
      success: false,
      error: 'Automatic table creation requires elevated permissions. The anon key cannot create tables. Please run the SQL manually in Supabase SQL Editor.',
      requiresManual: true
    };
  } catch (e) {
    console.error('Create table exception:', e);
    return { success: false, error: e.message };
  }
}

// Show appropriate UI based on table detection
function showTableOptions(tableExists) {
  const messageDiv = document.getElementById('table-status-message');
  const buttonsDiv = document.getElementById('table-action-buttons');
  const loadingDiv = document.getElementById('table-detection-loading');
  const sqlScript = document.getElementById('sql-script');
  const errorDiv = document.getElementById('table-error');
  const manualDiv = document.getElementById('manual-instructions');
  const codeBlock = sqlScript.parentElement; // The div.code-block container
  const btnFinish = document.getElementById('btn-finish');

  // Hide loading and error states
  loadingDiv.classList.remove('show');
  errorDiv.classList.remove('show');
  manualDiv.classList.add('hidden');

  if (tableExists) {
    // Table exists - no further action needed
    messageDiv.textContent = "✓ Table 'linkedin_notes' found with required structure";
    messageDiv.className = 'exists';

    // Hide SQL and copy button - not needed
    codeBlock.style.display = 'none';

    // Hide action buttons - no choices to make
    buttonsDiv.innerHTML = '';

    // Enable Finish button immediately
    btnFinish.disabled = false;
  } else {
    // Table doesn't exist
    messageDiv.textContent = "I need you to create the table 'linkedin_notes', the Supabase key requested by this extension is deliberately limited in scope and cannot create or drop tables";
    messageDiv.className = 'not-exists';

    // Show SQL code block
    codeBlock.style.display = 'block';
    sqlScript.textContent = `CREATE TABLE linkedin_notes (
  profile_url TEXT PRIMARY KEY,
  note_content TEXT,
  last_modified TIMESTAMP DEFAULT NOW()
);`;

    // One button: Show Instructions
    buttonsDiv.innerHTML = `
      <button id="btn-create-table" class="primary">Show Me How</button>
    `;

    // Event listener
    document.getElementById('btn-create-table').addEventListener('click', handleCreateTable);
  }
}

// Handler: Use existing table
async function handleUseExisting() {
  // Just enable finish button
  const btnFinish = document.getElementById('btn-finish');
  btnFinish.disabled = false;

  const messageDiv = document.getElementById('table-status-message');
  messageDiv.textContent = "✓ Using existing table 'linkedin_notes'";
  messageDiv.className = 'exists';
}

// Handler: Drop and recreate table
async function handleDropRecreate() {
  const sqlScript = document.getElementById('sql-script');
  const errorDiv = document.getElementById('table-error');
  const manualDiv = document.getElementById('manual-instructions');
  const buttonsDiv = document.getElementById('table-action-buttons');

  // Update SQL display to show DROP + CREATE
  const dropCreateSql = `DROP TABLE IF EXISTS linkedin_notes;
CREATE TABLE linkedin_notes (
  profile_url TEXT PRIMARY KEY,
  note_content TEXT,
  last_modified TIMESTAMP DEFAULT NOW()
);`;

  sqlScript.textContent = dropCreateSql;

  // Show confirmation
  if (!confirm('⚠️ The SQL shown will DELETE all existing notes when you run it. Continue?')) {
    return;
  }

  // Check if manual creation is required (anon keys can't execute DDL)
  const result = await createTable(true);

  if (result.success) {
    // Success
    const messageDiv = document.getElementById('table-status-message');
    messageDiv.textContent = "✓ Table recreated successfully";
    messageDiv.className = 'exists';

    const btnFinish = document.getElementById('btn-finish');
    btnFinish.disabled = false;

    // Hide action buttons
    buttonsDiv.style.display = 'none';
  } else if (result.requiresManual) {
    // Show manual instructions - this is expected with anon key
    manualDiv.classList.remove('hidden');
    const messageDiv = document.getElementById('table-status-message');
    messageDiv.textContent = "Copy the SQL above and run it in Supabase SQL Editor, then verify below";
    messageDiv.className = 'not-exists';

    // Replace create button with verify button
    buttonsDiv.innerHTML = `
      <button id="btn-verify-table" class="secondary">I've run the SQL - Verify Table</button>
    `;
    document.getElementById('btn-verify-table').addEventListener('click', runTableDetection);
  } else {
    // Error - show all recovery options
    errorDiv.querySelector('.error-message').textContent = `Error: ${result.error}`;
    errorDiv.classList.add('show');
    manualDiv.classList.remove('hidden');

    // Re-enable button for retry
    btnDropRecreate.disabled = false;
    btnDropRecreate.textContent = 'Retry Drop & Recreate';
  }
}

// Handler: Create table
async function handleCreateTable() {
  const errorDiv = document.getElementById('table-error');
  const manualDiv = document.getElementById('manual-instructions');
  const buttonsDiv = document.getElementById('table-action-buttons');

  // Check if manual creation is required (anon keys can't execute DDL, we expect this to fail but keeping the option for future changes)
  const result = await createTable(false);

  if (result.success) {
    // Success
    const messageDiv = document.getElementById('table-status-message');
    messageDiv.textContent = "✓ Table created successfully";
    messageDiv.className = 'exists';

    const btnFinish = document.getElementById('btn-finish');
    btnFinish.disabled = false;

    // Hide action buttons
    buttonsDiv.style.display = 'none';
  } else if (result.requiresManual) {
    // Show manual instructions - this is expected with anon key
    manualDiv.classList.remove('hidden');
    const messageDiv = document.getElementById('table-status-message');
    messageDiv.textContent = "Copy the SQL and run it in Supabase SQL Editor, then verify below";
    messageDiv.className = 'not-exists';

    // Replace create button with verify button
    buttonsDiv.innerHTML = `
      <button id="btn-verify-table" class="secondary">I've run the SQL - Verify Table</button>
    `;
    document.getElementById('btn-verify-table').addEventListener('click', runTableDetection);
  } else {
    // Error - show all recovery options
    errorDiv.querySelector('.error-message').textContent = `Error: ${result.error}`;
    errorDiv.classList.add('show');
    manualDiv.classList.remove('hidden');

    // Re-enable button for retry
    btnCreate.disabled = false;
    btnCreate.textContent = 'Retry Create Table';
  }
}

// Run table detection and update UI
async function runTableDetection() {
  const loadingDiv = document.getElementById('table-detection-loading');
  const errorDiv = document.getElementById('table-error');

  // Show loading
  loadingDiv.classList.add('show');
  errorDiv.classList.remove('show');

  // Detect table
  const result = await detectTable();

  if (result.error) {
    // Detection failed
    loadingDiv.classList.remove('show');
    errorDiv.querySelector('.error-message').textContent = `Detection failed: ${result.error}. Please verify manually.`;
    errorDiv.classList.add('show');

    // Show default "create table" UI
    showTableOptions(false);
  } else {
    // Detection succeeded
    showTableOptions(result.exists);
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

    console.log('[testConnection] Testing URL:', url);
    console.log('[testConnection] Creating Supabase client...');
    supabaseClient = window.supabase.createClient(url, key);

    // Test connection by trying to query any table (doesn't matter if it exists)
    // The Supabase client handles CORS properly, unlike raw fetch
    console.log('[testConnection] Testing connection via Supabase client...');
    const { data, error } = await supabaseClient
      .from('_test_connection')
      .select('*')
      .limit(0);

    console.log('[testConnection] Response:', { data, error });

    // Check if error is auth-related (bad credentials)
    // Any other error (table not found, etc.) means connection works
    if (error && (error.code === 'PGRST301' || error.message?.includes('JWT'))) {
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

// Content script to extract profile information from LinkedIn page
(function() {
  // Get profile name from h1
  function getProfileName() {
    const h1 = document.querySelector('h1');
    return h1 ? h1.textContent.trim() : null;
  }

  // Listen for messages from popup
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'getProfileName') {
      sendResponse({ name: getProfileName() });
    }
    return true;
  });
})();

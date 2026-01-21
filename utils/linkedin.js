/**
 * LinkedIn Profile URL Utilities
 */

/**
 * Extracts the profile ID from a LinkedIn profile URL
 * @param {string} url - The LinkedIn URL to parse
 * @returns {string|null} The profile ID or null if not a profile URL
 */
export function extractProfileId(url) {
    try {
        const regex = /linkedin\.com\/in\/([^/?]+)/;
        const match = url.match(regex);
        return match ? match[1] : null;
    } catch (error) {
        return null;
    }
}

/**
 * Checks if a URL is a LinkedIn profile page
 * @param {string} url - The URL to check
 * @returns {boolean} True if it's a LinkedIn profile URL
 */
export function isLinkedInProfile(url) {
    return extractProfileId(url) !== null;
}

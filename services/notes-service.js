/**
 * Service for managing LinkedIn notes via Supabase
 */
export class SupabaseNotesService {
  constructor(config) {
    if (!config.url || !config.key) {
      throw new Error('Supabase URL and key are required');
    }
    // Use global supabase from UMD build loaded in popup.html
    const createClient = window.supabase?.createClient;
    if (!createClient) {
      throw new Error('Supabase library not loaded');
    }
    this.client = createClient(config.url, config.key);
  }

  /**
   * Save or update a note
   * @param {string} profileUrl - LinkedIn profile ID
   * @param {string} content - HTML content from Quill
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async saveNote(profileUrl, content) {
    try {
      const { error } = await this.client
        .from('linkedin_notes')
        .upsert({
          profile_url: profileUrl,
          note_content: content,
          last_modified: new Date().toISOString()
        });

      if (error) {
        console.error('Supabase save error:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (e) {
      console.error('Save note exception:', e);
      return { success: false, error: e.message };
    }
  }

  /**
   * Load a note for a profile
   * @param {string} profileUrl - LinkedIn profile ID
   * @returns {Promise<{content: string|null, error?: string}>}
   */
  async loadNote(profileUrl) {
    try {
      const { data, error } = await this.client
        .from('linkedin_notes')
        .select('note_content')
        .eq('profile_url', profileUrl)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
        console.error('Supabase load error:', error);
        return { content: null, error: error.message };
      }

      return { content: data?.note_content || null };
    } catch (e) {
      console.error('Load note exception:', e);
      return { content: null, error: e.message };
    }
  }

  /**
   * Search notes by content
   * @param {string} query - Search query
   * @returns {Promise<{results: Array, error?: string}>}
   */
  async searchNotes(query) {
    try {
      const { data, error } = await this.client
        .from('linkedin_notes')
        .select('profile_url, note_content, last_modified')
        .ilike('note_content', `%${query}%`)
        .order('last_modified', { ascending: false });

      if (error) {
        console.error('Supabase search error:', error);
        return { results: [], error: error.message };
      }

      return { results: data || [] };
    } catch (e) {
      console.error('Search notes exception:', e);
      return { results: [], error: e.message };
    }
  }
}

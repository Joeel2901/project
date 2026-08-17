/**
 * NexusAI - LocalStorage State Management
 */

const StorageManager = {
  KEYS: {
    API_KEY_PREFIX: 'nexus_api_key_',
    ACTIVE_PROVIDER: 'nexus_active_provider',
    ACTIVE_MODEL_PREFIX: 'nexus_active_model_',
    CUSTOM_MODEL_PREFIX: 'nexus_custom_model_',
    SYSTEM_PROMPT: 'nexus_system_prompt',
    SESSIONS: 'nexus_chat_sessions',
    ACTIVE_SESSION_ID: 'nexus_active_session_id'
  },

  // API Key Management
  getApiKey(provider) {
    return localStorage.getItem(this.KEYS.API_KEY_PREFIX + provider) || '';
  },

  setApiKey(provider, key) {
    if (!key || !key.trim()) {
      localStorage.removeItem(this.KEYS.API_KEY_PREFIX + provider);
    } else {
      localStorage.setItem(this.KEYS.API_KEY_PREFIX + provider, key.trim());
    }
  },

  deleteApiKey(provider) {
    localStorage.removeItem(this.KEYS.API_KEY_PREFIX + provider);
  },

  hasApiKey(provider) {
    const key = this.getApiKey(provider);
    return Boolean(key && key.trim().length > 0);
  },

  // Provider & Model State
  getActiveProvider() {
    return localStorage.getItem(this.KEYS.ACTIVE_PROVIDER) || 'gemini';
  },

  setActiveProvider(provider) {
    localStorage.setItem(this.KEYS.ACTIVE_PROVIDER, provider);
  },

  getActiveModel(provider) {
    const custom = localStorage.getItem(this.KEYS.CUSTOM_MODEL_PREFIX + provider);
    if (custom && custom.trim()) return custom.trim();
    
    const providerCfg = window.PROVIDER_CONFIG[provider];
    const saved = localStorage.getItem(this.KEYS.ACTIVE_MODEL_PREFIX + provider);
    
    // Check if saved model is deprecated (e.g. gemini-2.5-flash or gemini-2.0-flash)
    if (saved && providerCfg) {
      const exists = providerCfg.models.some(m => m.id === saved);
      if (exists) return saved;
    }

    return providerCfg ? providerCfg.defaultModel : '';
  },

  setActiveModel(provider, modelId) {
    localStorage.setItem(this.KEYS.ACTIVE_MODEL_PREFIX + provider, modelId);
  },

  getCustomModel(provider) {
    return localStorage.getItem(this.KEYS.CUSTOM_MODEL_PREFIX + provider) || '';
  },

  setCustomModel(provider, modelId) {
    if (!modelId || !modelId.trim()) {
      localStorage.removeItem(this.KEYS.CUSTOM_MODEL_PREFIX + provider);
    } else {
      localStorage.setItem(this.KEYS.CUSTOM_MODEL_PREFIX + provider, modelId.trim());
    }
  },

  getSystemPrompt() {
    return localStorage.getItem(this.KEYS.SYSTEM_PROMPT) || 'You are a helpful, expert AI assistant. Provide concise, well-formatted markdown responses.';
  },

  setSystemPrompt(prompt) {
    localStorage.setItem(this.KEYS.SYSTEM_PROMPT, prompt.trim());
  },

  // Chat Session Management
  getSessions() {
    try {
      const data = localStorage.getItem(this.KEYS.SESSIONS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to parse sessions from storage:', e);
      return [];
    }
  },

  saveSessions(sessions) {
    try {
      localStorage.setItem(this.KEYS.SESSIONS, JSON.stringify(sessions));
    } catch (e) {
      console.error('Failed to save sessions to storage:', e);
    }
  },

  getActiveSessionId() {
    return localStorage.getItem(this.KEYS.ACTIVE_SESSION_ID) || null;
  },

  setActiveSessionId(id) {
    if (!id) {
      localStorage.removeItem(this.KEYS.ACTIVE_SESSION_ID);
    } else {
      localStorage.setItem(this.KEYS.ACTIVE_SESSION_ID, id);
    }
  },

  getSession(id) {
    const sessions = this.getSessions();
    return sessions.find(s => s.id === id) || null;
  },

  createSession(title = 'New Conversation') {
    const sessions = this.getSessions();
    const newSession = {
      id: 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      title: title,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      provider: this.getActiveProvider(),
      model: this.getActiveModel(this.getActiveProvider()),
      messages: []
    };
    sessions.unshift(newSession);
    this.saveSessions(sessions);
    this.setActiveSessionId(newSession.id);
    return newSession;
  },

  updateSession(updatedSession) {
    const sessions = this.getSessions();
    const index = sessions.findIndex(s => s.id === updatedSession.id);
    if (index !== -1) {
      updatedSession.updatedAt = new Date().toISOString();
      sessions[index] = updatedSession;
      this.saveSessions(sessions);
    }
  },

  deleteSession(id) {
    let sessions = this.getSessions();
    sessions = sessions.filter(s => s.id !== id);
    this.saveSessions(sessions);
    if (this.getActiveSessionId() === id) {
      const nextId = sessions.length > 0 ? sessions[0].id : null;
      this.setActiveSessionId(nextId);
    }
  },

  clearAllData() {
    localStorage.clear();
  }
};

window.StorageManager = StorageManager;

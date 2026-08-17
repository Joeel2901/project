/**
 * NexusAI - Main Application Bootstrap & Event Handlers
 */

document.addEventListener('DOMContentLoaded', () => {
  const ui = new window.UIController();
  const api = new window.ApiClient();
  const storage = window.StorageManager;

  let activeModalProvider = storage.getActiveProvider();

  // Initialize UI State
  initApp();

  function initApp() {
    // 1. Check or create active session
    let sessions = storage.getSessions();
    let activeId = storage.getActiveSessionId();

    if (!sessions || sessions.length === 0) {
      const newSession = storage.createSession('New Conversation');
      sessions = [newSession];
      activeId = newSession.id;
    } else if (!activeId || !storage.getSession(activeId)) {
      activeId = sessions[0].id;
      storage.setActiveSessionId(activeId);
    }

    // 2. Load active provider & model
    const activeProvider = storage.getActiveProvider();
    const activeModel = storage.getActiveModel(activeProvider);

    ui.updateProviderAndModelUI(activeProvider, activeModel);
    loadHistoryList();
    loadActiveSession();

    // 3. Setup event listeners
    setupEventListeners();
    setupSettingsModalEvents();
    setupImageDragAndPaste();
    ui.refreshIcons();
  }

  function loadHistoryList() {
    const sessions = storage.getSessions();
    const activeId = storage.getActiveSessionId();
    ui.renderHistoryList(
      sessions,
      activeId,
      (sessionId) => switchSession(sessionId),
      (sessionId) => deleteSession(sessionId)
    );
  }

  function loadActiveSession() {
    const activeId = storage.getActiveSessionId();
    const session = storage.getSession(activeId);
    ui.renderSessionMessages(session);
  }

  function switchSession(sessionId) {
    storage.setActiveSessionId(sessionId);
    loadHistoryList();
    loadActiveSession();
    // Close sidebar on mobile
    if (window.innerWidth <= 768) {
      ui.elements.sidebar.classList.remove('open');
      ui.elements.sidebarOverlay.classList.remove('active');
    }
  }

  function deleteSession(sessionId) {
    storage.deleteSession(sessionId);
    const sessions = storage.getSessions();
    if (sessions.length === 0) {
      storage.createSession('New Conversation');
    }
    loadHistoryList();
    loadActiveSession();
    ui.showToast('Conversation deleted', 'info');
  }

  function setupEventListeners() {
    // New Chat Button
    ui.elements.newChatBtn.addEventListener('click', () => {
      const newSession = storage.createSession('New Conversation');
      loadHistoryList();
      loadActiveSession();
      ui.elements.messageInput.focus();
      if (window.innerWidth <= 768) {
        ui.elements.sidebar.classList.remove('open');
        ui.elements.sidebarOverlay.classList.remove('active');
      }
    });

    // Clear Current Chat
    ui.elements.clearChatBtn.addEventListener('click', () => {
      const activeId = storage.getActiveSessionId();
      const session = storage.getSession(activeId);
      if (session && session.messages.length > 0) {
        if (confirm('Clear all messages in the current conversation?')) {
          session.messages = [];
          session.title = 'New Conversation';
          storage.updateSession(session);
          loadHistoryList();
          loadActiveSession();
          ui.showToast('Conversation cleared', 'info');
        }
      }
    });

    // Sidebar Toggles
    ui.elements.toggleSidebarBtn.addEventListener('click', () => {
      ui.elements.sidebar.classList.toggle('open');
      ui.elements.sidebarOverlay.classList.toggle('active');
    });

    ui.elements.closeSidebarBtn.addEventListener('click', () => {
      ui.elements.sidebar.classList.remove('open');
      ui.elements.sidebarOverlay.classList.remove('active');
    });

    ui.elements.sidebarOverlay.addEventListener('click', () => {
      ui.elements.sidebar.classList.remove('open');
      ui.elements.sidebarOverlay.classList.remove('active');
    });

    // Model Dropdown Change in Header
    ui.elements.modelDropdown.addEventListener('change', (e) => {
      const provider = storage.getActiveProvider();
      const newModel = e.target.value;
      storage.setActiveModel(provider, newModel);
      ui.updateVisionBadge(provider, newModel);
    });

    // Switch to Vision Model Banner Button
    ui.elements.switchVisionBtn.addEventListener('click', () => {
      const provider = storage.getActiveProvider();
      const cfg = window.PROVIDER_CONFIG[provider];
      const visionModel = cfg.models.find(m => m.vision);
      if (visionModel) {
        storage.setActiveModel(provider, visionModel.id);
        ui.updateProviderAndModelUI(provider, visionModel.id);
        ui.showToast(`Switched to vision model: ${visionModel.name}`, 'success');
      }
    });

    ui.elements.closeWarningBtn.addEventListener('click', () => {
      ui.elements.visionWarningBanner.classList.add('hidden');
    });

    // Quick Prompt Cards
    document.querySelectorAll('.quick-card').forEach(card => {
      card.addEventListener('click', () => {
        const prompt = card.dataset.prompt;
        ui.elements.messageInput.value = prompt;
        autoResizeTextarea();
        ui.elements.messageInput.focus();
      });
    });

    // Image Picker Input
    ui.elements.attachBtn.addEventListener('click', () => {
      ui.elements.imageFileInput.click();
    });

    ui.elements.imageFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        ui.setAttachment(e.target.files[0]);
      }
    });

    ui.elements.removeAttachmentBtn.addEventListener('click', () => {
      ui.clearAttachment();
    });

    // Auto resize textarea
    ui.elements.messageInput.addEventListener('input', autoResizeTextarea);

    function autoResizeTextarea() {
      const textarea = ui.elements.messageInput;
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 180) + 'px';
    }

    // Submit with Enter (Shift+Enter for newline)
    ui.elements.messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    ui.elements.chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      sendMessage();
    });

    // Stop Button
    ui.elements.stopBtn.addEventListener('click', () => {
      api.abort();
      ui.setGenerating(false);
      ui.showToast('Generation stopped', 'info');
    });
  }

  function setupImageDragAndPaste() {
    // Paste screenshot from clipboard
    document.addEventListener('paste', (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            ui.setAttachment(file);
            ui.showToast('Image pasted from clipboard', 'info');
            break;
          }
        }
      }
    });

    // Drag and Drop
    const container = document.body;
    ['dragenter', 'dragover'].forEach(eventName => {
      container.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      }, false);
    });

    container.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const files = e.dataTransfer.files;
      if (files && files.length > 0 && files[0].type.startsWith('image/')) {
        ui.setAttachment(files[0]);
        ui.showToast('Image attached', 'info');
      }
    }, false);
  }

  // ==========================================================
  // Send Message & Handle Streaming
  // ==========================================================
  async function sendMessage() {
    const text = ui.elements.messageInput.value.trim();
    const attachment = ui.currentAttachment;

    if (!text && !attachment) return;
    if (api.isGenerating()) return;

    const provider = storage.getActiveProvider();
    const model = storage.getActiveModel(provider);
    const apiKey = storage.getApiKey(provider);

    if (!apiKey) {
      ui.showToast(`Please enter your ${window.PROVIDER_CONFIG[provider].name} API key in Settings first.`, 'error', 4500);
      openSettingsModal(provider);
      return;
    }

    const activeId = storage.getActiveSessionId();
    let session = storage.getSession(activeId);
    if (!session) {
      session = storage.createSession('New Conversation');
    }

    // Build User Message
    const userMsg = {
      id: 'msg_' + Date.now(),
      role: 'user',
      text: text,
      createdAt: new Date().toISOString()
    };

    if (attachment) {
      userMsg.image = {
        data: attachment.data,
        mimeType: attachment.mimeType,
        name: attachment.name
      };
    }

    // Update conversation title if first message
    if (session.messages.length === 0) {
      const title = text ? (text.slice(0, 30) + (text.length > 30 ? '...' : '')) : (attachment ? 'Image Analysis' : 'New Chat');
      session.title = title;
    }

    session.messages.push(userMsg);
    storage.updateSession(session);
    loadHistoryList();

    // Render User Message in UI
    ui.appendMessage(userMsg, true);

    // Clear Inputs
    ui.elements.messageInput.value = '';
    ui.elements.messageInput.style.height = 'auto';
    ui.clearAttachment();

    // Create streaming UI bubble for assistant
    const streamTarget = ui.createStreamingMessage();
    ui.setGenerating(true);

    let fullResponseText = '';

    await api.streamChat({
      provider: provider,
      model: model,
      apiKey: apiKey,
      messages: session.messages,
      systemPrompt: storage.getSystemPrompt(),
      onChunk: (delta, accumulated) => {
        fullResponseText = accumulated;
        streamTarget.update(accumulated);
      },
      onFinish: (finalText) => {
        const textToSave = finalText || fullResponseText;
        streamTarget.finalize(textToSave || '(Empty response)');
        ui.setGenerating(false);

        // Save Assistant Message
        const assistantMsg = {
          id: 'msg_' + Date.now(),
          role: 'assistant',
          text: textToSave,
          createdAt: new Date().toISOString()
        };
        session.messages.push(assistantMsg);
        storage.updateSession(session);
      },
      onError: (err) => {
        ui.setGenerating(false);
        const errMsg = `⚠️ **Error**: ${err.message || 'An unexpected error occurred during generation.'}`;
        streamTarget.finalize(errMsg);
        ui.showToast(err.message || 'Error generating response', 'error', 5000);
      }
    });
  }

  // ==========================================================
  // Settings Modal Handlers
  // ==========================================================
  function setupSettingsModalEvents() {
    ui.elements.openSettingsBtn.addEventListener('click', () => {
      openSettingsModal(storage.getActiveProvider());
    });

    ui.elements.headerSettingsBtn.addEventListener('click', () => {
      openSettingsModal(storage.getActiveProvider());
    });

    ui.elements.closeSettingsModalBtn.addEventListener('click', closeSettingsModal);
    ui.elements.closeSettingsFooterBtn.addEventListener('click', closeSettingsModal);

    // Click outside dialog to close
    ui.elements.settingsModal.addEventListener('click', (e) => {
      if (e.target === ui.elements.settingsModal) {
        closeSettingsModal();
      }
    });

    // Provider Tabs
    const tabs = ui.elements.providerTabs.querySelectorAll('.provider-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const providerId = tab.dataset.provider;
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeModalProvider = providerId;
        storage.setActiveProvider(providerId);
        loadProviderSettingsInModal(providerId);
        ui.updateProviderAndModelUI(providerId, storage.getActiveModel(providerId));
      });
    });

    // Toggle Password Visibility
    ui.elements.toggleKeyVisibilityBtn.addEventListener('click', () => {
      const input = ui.elements.apiKeyInput;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      ui.elements.toggleKeyVisibilityBtn.innerHTML = isPassword 
        ? '<i data-lucide="eye-off"></i>' 
        : '<i data-lucide="eye"></i>';
      ui.refreshIcons();
    });

    // Save Key Button
    ui.elements.saveKeyBtn.addEventListener('click', async () => {
      const keyVal = ui.elements.apiKeyInput.value.trim();
      if (!keyVal) {
        ui.elements.keyStatusMsg.className = 'key-status-msg error';
        ui.elements.keyStatusMsg.textContent = 'Please enter a valid API key string.';
        return;
      }

      storage.setApiKey(activeModalProvider, keyVal);
      ui.elements.keyStatusMsg.className = 'key-status-msg success';
      ui.elements.keyStatusMsg.textContent = 'API key saved securely. Syncing active models...';
      ui.showToast(`${window.PROVIDER_CONFIG[activeModalProvider].name} API key saved!`, 'success');
      ui.updateProviderAndModelUI(activeModalProvider, storage.getActiveModel(activeModalProvider));

      // Auto-fetch active models for this key
      try {
        const liveModels = await api.fetchLiveModels(activeModalProvider, keyVal);
        if (liveModels && liveModels.length > 0) {
          window.PROVIDER_CONFIG[activeModalProvider].models = liveModels;
          const current = storage.getActiveModel(activeModalProvider);
          const stillValid = liveModels.some(m => m.id === current);
          if (!stillValid) {
            storage.setActiveModel(activeModalProvider, liveModels[0].id);
          }
          loadProviderSettingsInModal(activeModalProvider);
          ui.updateProviderAndModelUI(activeModalProvider, storage.getActiveModel(activeModalProvider));
          ui.elements.keyStatusMsg.textContent = `API key active • ${liveModels.length} models verified`;
        }
      } catch (e) {
        console.log('Model auto-discovery notice:', e.message);
        ui.elements.keyStatusMsg.textContent = 'API key saved securely in local storage.';
      }
    });

    // Delete Key Button
    ui.elements.deleteKeyBtn.addEventListener('click', () => {
      if (confirm(`Remove API key for ${window.PROVIDER_CONFIG[activeModalProvider].name}?`)) {
        storage.deleteApiKey(activeModalProvider);
        ui.elements.apiKeyInput.value = '';
        ui.elements.keyStatusMsg.className = 'key-status-msg';
        ui.elements.keyStatusMsg.textContent = 'API key deleted.';
        ui.showToast('API key removed', 'info');
        ui.updateProviderAndModelUI(activeModalProvider, storage.getActiveModel(activeModalProvider));
      }
    });

    // Fetch live models button
    if (ui.elements.fetchModelsBtn) {
      ui.elements.fetchModelsBtn.addEventListener('click', async () => {
        const apiKey = storage.getApiKey(activeModalProvider);
        if (!apiKey && activeModalProvider !== 'openrouter') {
          ui.showToast(`Please enter and save your ${window.PROVIDER_CONFIG[activeModalProvider].name} API key first.`, 'error');
          return;
        }

        ui.elements.fetchModelsBtn.innerHTML = '<i data-lucide="loader-2" class="spin" style="width:12px;height:12px;vertical-align:middle;"></i> Fetching...';
        ui.refreshIcons();

        try {
          const liveModels = await api.fetchLiveModels(activeModalProvider, apiKey);
          if (liveModels && liveModels.length > 0) {
            window.PROVIDER_CONFIG[activeModalProvider].models = liveModels;
            loadProviderSettingsInModal(activeModalProvider);
            ui.showToast(`Loaded ${liveModels.length} active models from ${window.PROVIDER_CONFIG[activeModalProvider].name}!`, 'success');
          } else {
            ui.showToast('No models returned from API', 'info');
          }
        } catch (err) {
          console.error('Fetch live models failed:', err);
          ui.showToast(`Failed to load models: ${err.message}`, 'error', 4000);
        } finally {
          ui.elements.fetchModelsBtn.innerHTML = '<i data-lucide="refresh-cw" style="width:12px;height:12px;vertical-align:middle;"></i> Load Models from API';
          ui.refreshIcons();
        }
      });
    }

    // Modal Model Selector Change
    ui.elements.modalModelSelect.addEventListener('change', (e) => {
      const newModel = e.target.value;
      storage.setActiveModel(activeModalProvider, newModel);
      storage.setCustomModel(activeModalProvider, '');
      ui.elements.customModelInput.value = '';
      updateModalModelInfo(activeModalProvider, newModel);
      ui.updateProviderAndModelUI(activeModalProvider, newModel);
    });

    // Custom Model Input
    ui.elements.customModelInput.addEventListener('input', (e) => {
      const customVal = e.target.value.trim();
      if (customVal) {
        storage.setCustomModel(activeModalProvider, customVal);
        storage.setActiveModel(activeModalProvider, customVal);
        updateModalModelInfo(activeModalProvider, customVal);
        ui.updateProviderAndModelUI(activeModalProvider, customVal);
      }
    });

    // System Prompt Change
    ui.elements.systemPromptInput.addEventListener('change', (e) => {
      storage.setSystemPrompt(e.target.value);
      ui.showToast('System instructions updated', 'info');
    });

    // Clear All Local Data
    ui.elements.clearAllStorageBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to erase all stored API keys, history, and settings from this browser?')) {
        storage.clearAllData();
        location.reload();
      }
    });
  }

  function openSettingsModal(providerId) {
    activeModalProvider = providerId || storage.getActiveProvider();
    
    // Set active tab
    const tabs = ui.elements.providerTabs.querySelectorAll('.provider-tab');
    tabs.forEach(t => {
      if (t.dataset.provider === activeModalProvider) {
        t.classList.add('active');
      } else {
        t.classList.remove('active');
      }
    });

    loadProviderSettingsInModal(activeModalProvider);
    ui.elements.systemPromptInput.value = storage.getSystemPrompt();
    ui.elements.settingsModal.classList.remove('hidden');
    ui.refreshIcons();
  }

  function closeSettingsModal() {
    ui.elements.settingsModal.classList.add('hidden');
    const activeProvider = storage.getActiveProvider();
    const activeModel = storage.getActiveModel(activeProvider);
    ui.updateProviderAndModelUI(activeProvider, activeModel);
  }

  function loadProviderSettingsInModal(providerId) {
    const providerCfg = window.PROVIDER_CONFIG[providerId];
    if (!providerCfg) return;

    ui.elements.apiKeyLabel.textContent = `${providerCfg.name} API Key`;
    ui.elements.getKeyLink.href = providerCfg.keyUrl;
    ui.elements.apiKeyInput.placeholder = providerCfg.placeholder;
    ui.elements.apiKeyInput.value = storage.getApiKey(providerId);

    const hasKey = storage.hasApiKey(providerId);
    ui.elements.keyStatusMsg.className = hasKey ? 'key-status-msg success' : 'key-status-msg';
    ui.elements.keyStatusMsg.textContent = hasKey ? 'API Key is configured & active' : 'No API key configured yet.';

    // Populate model select in modal
    ui.elements.modalModelSelect.innerHTML = '';
    const activeModel = storage.getActiveModel(providerId);
    const customModel = storage.getCustomModel(providerId);

    providerCfg.models.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.name + (m.vision ? ' ✨' : '');
      if (m.id === activeModel && !customModel) opt.selected = true;
      ui.elements.modalModelSelect.appendChild(opt);
    });

    ui.elements.customModelInput.value = customModel;
    updateModalModelInfo(providerId, activeModel);
  }

  function updateModalModelInfo(providerId, modelId) {
    const providerCfg = window.PROVIDER_CONFIG[providerId];
    const isVision = ui.isModelVisionCapable(providerId, modelId);
    const modelObj = providerCfg.models.find(m => m.id === modelId);

    if (isVision) {
      ui.elements.modalVisionTag.className = 'info-tag';
      ui.elements.modalVisionTag.innerHTML = '<i data-lucide="check-circle-2" style="width:14px;height:14px;"></i> Vision Capable (Supports Images)';
    } else {
      ui.elements.modalVisionTag.className = 'info-tag no-vision';
      ui.elements.modalVisionTag.innerHTML = '<i data-lucide="x-circle" style="width:14px;height:14px;"></i> Text Only (No Image Support)';
    }

    ui.elements.modelDescriptionText.textContent = modelObj ? modelObj.description : 'Custom model ID specified by user.';
    ui.refreshIcons();
  }
});

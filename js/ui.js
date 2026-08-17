/**
 * NexusAI - UI Controller & DOM Manipulation
 */

class UIController {
  constructor() {
    this.elements = {
      // Layout & Sidebar
      sidebar: document.getElementById('sidebar'),
      sidebarOverlay: document.getElementById('sidebarOverlay'),
      toggleSidebarBtn: document.getElementById('toggleSidebarBtn'),
      closeSidebarBtn: document.getElementById('closeSidebarBtn'),
      newChatBtn: document.getElementById('newChatBtn'),
      historyList: document.getElementById('historyList'),
      currentProviderBadge: document.getElementById('currentProviderBadge'),
      apiStatusIndicator: document.getElementById('apiStatusIndicator'),
      
      // Header
      headerProviderPill: document.getElementById('headerProviderPill'),
      modelDropdown: document.getElementById('modelDropdown'),
      headerVisionBadge: document.getElementById('headerVisionBadge'),
      headerSettingsBtn: document.getElementById('headerSettingsBtn'),
      clearChatBtn: document.getElementById('clearChatBtn'),
      
      // Vision Banner
      visionWarningBanner: document.getElementById('visionWarningBanner'),
      visionWarningText: document.getElementById('visionWarningText'),
      switchVisionBtn: document.getElementById('switchVisionBtn'),
      closeWarningBtn: document.getElementById('closeWarningBtn'),

      // Chat Messages
      messagesContainer: document.getElementById('messagesContainer'),
      welcomeScreen: document.getElementById('welcomeScreen'),
      messagesList: document.getElementById('messagesList'),

      // Input Area
      chatForm: document.getElementById('chatForm'),
      messageInput: document.getElementById('messageInput'),
      imageFileInput: document.getElementById('imageFileInput'),
      attachBtn: document.getElementById('attachBtn'),
      sendBtn: document.getElementById('sendBtn'),
      stopBtn: document.getElementById('stopBtn'),
      attachmentPreviewContainer: document.getElementById('attachmentPreviewContainer'),
      previewImg: document.getElementById('previewImg'),
      attachmentFileName: document.getElementById('attachmentFileName'),
      removeAttachmentBtn: document.getElementById('removeAttachmentBtn'),

      // Settings Modal
      settingsModal: document.getElementById('settingsModal'),
      openSettingsBtn: document.getElementById('openSettingsBtn'),
      closeSettingsModalBtn: document.getElementById('closeSettingsModalBtn'),
      closeSettingsFooterBtn: document.getElementById('closeSettingsFooterBtn'),
      providerTabs: document.getElementById('providerTabs'),
      apiKeyLabel: document.getElementById('apiKeyLabel'),
      apiKeyInput: document.getElementById('apiKeyInput'),
      getKeyLink: document.getElementById('getKeyLink'),
      toggleKeyVisibilityBtn: document.getElementById('toggleKeyVisibilityBtn'),
      saveKeyBtn: document.getElementById('saveKeyBtn'),
      deleteKeyBtn: document.getElementById('deleteKeyBtn'),
      keyStatusMsg: document.getElementById('keyStatusMsg'),
      fetchModelsBtn: document.getElementById('fetchModelsBtn'),
      modalModelSelect: document.getElementById('modalModelSelect'),
      modalVisionTag: document.getElementById('modalVisionTag'),
      modelDescriptionText: document.getElementById('modelDescriptionText'),
      customModelInput: document.getElementById('customModelInput'),
      systemPromptInput: document.getElementById('systemPromptInput'),
      clearAllStorageBtn: document.getElementById('clearAllStorageBtn'),

      // Toasts
      toastContainer: document.getElementById('toastContainer')
    };

    this.currentAttachment = null; // { data: base64, mimeType: string, name: string }
    this.initMarkdown();
  }

  initMarkdown() {
    if (window.marked) {
      marked.setOptions({
        breaks: true,
        gfm: true,
        highlight: function(code, lang) {
          if (window.hljs && lang && hljs.getLanguage(lang)) {
            try {
              return hljs.highlight(code, { language: lang }).value;
            } catch (__) {}
          }
          if (window.hljs) {
            try {
              return hljs.highlightAuto(code).value;
            } catch (__) {}
          }
          return code;
        }
      });
    }
  }

  refreshIcons() {
    if (window.lucide) {
      lucide.createIcons();
    }
  }

  // Toast Notifications
  showToast(message, type = 'info', duration = 3500) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-circle';

    toast.innerHTML = `
      <i data-lucide="${iconName}"></i>
      <span>${this.escapeHtml(message)}</span>
    `;

    this.elements.toastContainer.appendChild(toast);
    this.refreshIcons();

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Markdown parsing with custom code wrappers & copy buttons
  renderMarkdown(text) {
    if (!window.marked) {
      return this.escapeHtml(text).replace(/\n/g, '<br>');
    }
    
    try {
      const rawHtml = marked.parse(text);
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = rawHtml;

      // Enhance pre code blocks
      const preBlocks = tempDiv.querySelectorAll('pre');
      preBlocks.forEach(pre => {
        const code = pre.querySelector('code');
        const langClass = code ? Array.from(code.classList).find(c => c.startsWith('language-')) : null;
        const lang = langClass ? langClass.replace('language-', '') : 'code';

        const wrapper = document.createElement('div');
        wrapper.className = 'code-block-wrapper';

        const header = document.createElement('div');
        header.className = 'code-block-header';
        header.innerHTML = `
          <span>${lang}</span>
          <button type="button" class="copy-code-btn" title="Copy code">
            <i data-lucide="copy" style="width:13px;height:13px;"></i> Copy
          </button>
        `;

        wrapper.appendChild(header);
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const copyBtn = header.querySelector('.copy-code-btn');
        copyBtn.addEventListener('click', () => {
          const codeText = code ? code.innerText : pre.innerText;
          navigator.clipboard.writeText(codeText).then(() => {
            copyBtn.innerHTML = '<i data-lucide="check" style="width:13px;height:13px;color:#10b981;"></i> Copied!';
            if (window.lucide) lucide.createIcons();
            setTimeout(() => {
              copyBtn.innerHTML = '<i data-lucide="copy" style="width:13px;height:13px;"></i> Copy';
              if (window.lucide) lucide.createIcons();
            }, 2000);
          });
        });
      });

      return tempDiv.innerHTML;
    } catch (e) {
      console.error('Markdown parse error:', e);
      return this.escapeHtml(text);
    }
  }

  // Auto-scroll messages to bottom
  scrollToBottom(smooth = true) {
    const container = this.elements.messagesContainer;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto'
    });
  }

  // Sidebar Chats History
  renderHistoryList(sessions, activeSessionId, onSelect, onDelete) {
    this.elements.historyList.innerHTML = '';

    if (!sessions || sessions.length === 0) {
      const emptyMsg = document.createElement('div');
      emptyMsg.style.cssText = 'font-size:0.8rem; color:var(--text-muted); padding:0.75rem 0.5rem; text-align:center;';
      emptyMsg.textContent = 'No previous conversations';
      this.elements.historyList.appendChild(emptyMsg);
      return;
    }

    sessions.forEach(session => {
      const item = document.createElement('div');
      item.className = `history-item ${session.id === activeSessionId ? 'active' : ''}`;
      
      const titleSpan = document.createElement('span');
      titleSpan.className = 'history-item-title';
      titleSpan.textContent = session.title || 'Untitled Conversation';
      titleSpan.title = session.title;

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'history-delete-btn';
      deleteBtn.title = 'Delete conversation';
      deleteBtn.innerHTML = '<i data-lucide="trash" style="width:14px;height:14px;"></i>';

      item.appendChild(titleSpan);
      item.appendChild(deleteBtn);

      item.addEventListener('click', (e) => {
        if (e.target.closest('.history-delete-btn')) return;
        onSelect(session.id);
      });

      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onDelete(session.id);
      });

      this.elements.historyList.appendChild(item);
    });

    this.refreshIcons();
  }

  // Render full chat messages from session
  renderSessionMessages(session) {
    this.elements.messagesList.innerHTML = '';

    if (!session || !session.messages || session.messages.length === 0) {
      this.elements.welcomeScreen.classList.remove('hidden');
      return;
    }

    this.elements.welcomeScreen.classList.add('hidden');

    session.messages.forEach(msg => {
      this.appendMessage(msg, false);
    });

    this.scrollToBottom(false);
  }

  // Append a single message bubble
  appendMessage(msg, shouldScroll = true) {
    this.elements.welcomeScreen.classList.add('hidden');

    const row = document.createElement('div');
    row.className = `message-row ${msg.role}`;
    row.dataset.msgId = msg.id || ('msg_' + Date.now());

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.innerHTML = msg.role === 'user' 
      ? '<i data-lucide="user" style="width:18px;height:18px;"></i>' 
      : '<i data-lucide="sparkles" style="width:18px;height:18px;"></i>';

    const wrapper = document.createElement('div');
    wrapper.className = 'message-bubble-wrapper';

    // Image attachment if user message
    if (msg.image && msg.image.data) {
      const imgAttach = document.createElement('div');
      imgAttach.className = 'message-image-attachment';
      const img = document.createElement('img');
      img.src = msg.image.data;
      img.alt = 'Uploaded image';
      imgAttach.appendChild(img);
      wrapper.appendChild(imgAttach);
    }

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';

    if (msg.role === 'user') {
      bubble.textContent = msg.text;
    } else {
      bubble.innerHTML = this.renderMarkdown(msg.text || '');
    }

    wrapper.appendChild(bubble);

    // Assistant message actions (Copy response)
    if (msg.role === 'assistant') {
      const actions = document.createElement('div');
      actions.className = 'message-actions';
      actions.innerHTML = `
        <button type="button" class="action-icon-btn copy-msg-btn" title="Copy response">
          <i data-lucide="copy" style="width:14px;height:14px;"></i>
        </button>
      `;

      const copyBtn = actions.querySelector('.copy-msg-btn');
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(msg.text || '').then(() => {
          this.showToast('Copied to clipboard!', 'success', 2000);
        });
      });

      wrapper.appendChild(actions);
    }

    row.appendChild(avatar);
    row.appendChild(wrapper);

    this.elements.messagesList.appendChild(row);
    this.refreshIcons();

    if (shouldScroll) {
      this.scrollToBottom(true);
    }

    return row;
  }

  // Create or retrieve streaming assistant bubble
  createStreamingMessage() {
    this.elements.welcomeScreen.classList.add('hidden');

    const msgId = 'stream_' + Date.now();
    const row = document.createElement('div');
    row.className = 'message-row assistant';
    row.dataset.msgId = msgId;

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.innerHTML = '<i data-lucide="sparkles" style="width:18px;height:18px;"></i>';

    const wrapper = document.createElement('div');
    wrapper.className = 'message-bubble-wrapper';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = '<span class="typing-cursor"></span>';

    wrapper.appendChild(bubble);
    row.appendChild(avatar);
    row.appendChild(wrapper);

    this.elements.messagesList.appendChild(row);
    this.refreshIcons();
    this.scrollToBottom(true);

    return {
      row,
      bubble,
      update: (fullText) => {
        bubble.innerHTML = this.renderMarkdown(fullText) + '<span class="typing-cursor"></span>';
        this.refreshIcons();
        this.scrollToBottom(true);
      },
      finalize: (fullText) => {
        bubble.innerHTML = this.renderMarkdown(fullText);
        
        // Add action bar
        const actions = document.createElement('div');
        actions.className = 'message-actions';
        actions.innerHTML = `
          <button type="button" class="action-icon-btn copy-msg-btn" title="Copy response">
            <i data-lucide="copy" style="width:14px;height:14px;"></i>
          </button>
        `;

        const copyBtn = actions.querySelector('.copy-msg-btn');
        copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(fullText).then(() => {
            this.showToast('Copied to clipboard!', 'success', 2000);
          });
        });

        wrapper.appendChild(actions);
        this.refreshIcons();
        this.scrollToBottom(true);
      }
    };
  }

  // Update header & badge indicators
  updateProviderAndModelUI(providerId, modelId) {
    const providerCfg = window.PROVIDER_CONFIG[providerId];
    if (!providerCfg) return;

    this.elements.currentProviderBadge.textContent = providerCfg.badge;
    this.elements.currentProviderBadge.style.color = providerCfg.color;
    this.elements.headerProviderPill.textContent = providerCfg.badge;

    // Check API Key status
    const hasKey = window.StorageManager.hasApiKey(providerId);
    const dot = this.elements.apiStatusIndicator.querySelector('.status-dot');
    const text = this.elements.apiStatusIndicator.querySelector('.status-text');

    if (hasKey) {
      dot.className = 'status-dot configured';
      text.textContent = 'API Ready';
      this.elements.apiStatusIndicator.title = `${providerCfg.name} key configured`;
    } else {
      dot.className = 'status-dot unconfigured';
      text.textContent = 'Key Required';
      this.elements.apiStatusIndicator.title = `Configure ${providerCfg.name} key in Settings`;
    }

    // Populate Header Model Dropdown
    this.elements.modelDropdown.innerHTML = '';
    providerCfg.models.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.name + (m.vision ? ' (Vision)' : '');
      if (m.id === modelId) opt.selected = true;
      this.elements.modelDropdown.appendChild(opt);
    });

    // If custom model
    const custom = window.StorageManager.getCustomModel(providerId);
    if (custom && !providerCfg.models.some(m => m.id === custom)) {
      const opt = document.createElement('option');
      opt.value = custom;
      opt.textContent = `Custom: ${custom}`;
      opt.selected = true;
      this.elements.modelDropdown.appendChild(opt);
    }

    // Check Vision support of active model
    this.updateVisionBadge(providerId, modelId);
  }

  isModelVisionCapable(providerId, modelId) {
    const providerCfg = window.PROVIDER_CONFIG[providerId];
    if (!providerCfg) return false;
    const modelObj = providerCfg.models.find(m => m.id === modelId);
    if (modelObj) return Boolean(modelObj.vision);
    // Heuristic for custom models
    return /vision|4o|gemini|claude/i.test(modelId);
  }

  updateVisionBadge(providerId, modelId) {
    const isVision = this.isModelVisionCapable(providerId, modelId);
    if (isVision) {
      this.elements.headerVisionBadge.className = 'vision-indicator-badge';
      this.elements.headerVisionBadge.innerHTML = '<i data-lucide="eye" style="width:12px;height:12px;"></i> Vision';
    } else {
      this.elements.headerVisionBadge.className = 'vision-indicator-badge disabled';
      this.elements.headerVisionBadge.innerHTML = '<i data-lucide="eye-off" style="width:12px;height:12px;"></i> Text Only';
    }
    this.refreshIcons();

    // Check if attachment exists and warn if non-vision
    this.checkVisionWarning(providerId, modelId);
  }

  checkVisionWarning(providerId, modelId) {
    if (this.currentAttachment && !this.isModelVisionCapable(providerId, modelId)) {
      this.elements.visionWarningText.textContent = `The selected model (${modelId}) does not support image analysis. Your image will be ignored or rejected by the API.`;
      this.elements.visionWarningBanner.classList.remove('hidden');
    } else {
      this.elements.visionWarningBanner.classList.add('hidden');
    }
    this.refreshIcons();
  }

  // Image Attachment handling
  setAttachment(file) {
    if (!file || !file.type.startsWith('image/')) {
      this.showToast('Please select a valid image file (PNG, JPEG, WebP, GIF)', 'error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.showToast('Image file size must be under 10MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      this.currentAttachment = {
        data: e.target.result,
        mimeType: file.type,
        name: file.name
      };

      this.elements.previewImg.src = e.target.result;
      this.elements.attachmentFileName.textContent = file.name;
      this.elements.attachmentPreviewContainer.classList.remove('hidden');

      const providerId = window.StorageManager.getActiveProvider();
      const modelId = window.StorageManager.getActiveModel(providerId);
      this.checkVisionWarning(providerId, modelId);
    };
    reader.readAsDataURL(file);
  }

  clearAttachment() {
    this.currentAttachment = null;
    this.elements.previewImg.src = '';
    this.elements.attachmentFileName.textContent = '';
    this.elements.attachmentPreviewContainer.classList.add('hidden');
    this.elements.imageFileInput.value = '';
    this.elements.visionWarningBanner.classList.add('hidden');
  }

  // Set Generating state
  setGenerating(isGenerating) {
    if (isGenerating) {
      this.elements.sendBtn.classList.add('hidden');
      this.elements.stopBtn.classList.remove('hidden');
    } else {
      this.elements.sendBtn.classList.remove('hidden');
      this.elements.stopBtn.classList.add('hidden');
    }
  }
}

window.UIController = UIController;

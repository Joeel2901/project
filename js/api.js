/**
 * NexusAI - Multi-Provider Streaming API Client with Automatic Fallback Proxy
 */

class ApiClient {
  constructor() {
    this.currentAbortController = null;
  }

  abort() {
    if (this.currentAbortController) {
      this.currentAbortController.abort();
      this.currentAbortController = null;
      return true;
    }
    return false;
  }

  isGenerating() {
    return Boolean(this.currentAbortController);
  }

  /**
   * Resilient fetch that tries direct browser fetch first,
   * and automatically falls back to local server /api/proxy if CORS/adblocker blocks it.
   */
  async resilientFetch(url, options = {}) {
    try {
      // 1. Try direct fetch
      const directResponse = await fetch(url, options);
      return directResponse;
    } catch (err) {
      // If error is 'Failed to fetch' or network/CORS error, fallback to proxy
      if (err.name === 'AbortError') {
        throw err;
      }
      console.warn('Direct fetch failed (likely browser adblocker/CORS). Falling back to local proxy...', err);
      
      const proxyHeaders = {
        'Content-Type': 'application/json',
        'X-Target-URL': url,
        'X-Target-Headers': JSON.stringify(options.headers || {})
      };

      const proxyResponse = await fetch('/api/proxy', {
        method: options.method || 'POST',
        headers: proxyHeaders,
        body: options.body,
        signal: options.signal
      });

      return proxyResponse;
    }
  }

  /**
   * Main streaming dispatcher
   */
  async streamChat({
    provider,
    model,
    apiKey,
    messages,
    systemPrompt,
    onChunk,
    onFinish,
    onError
  }) {
    if (!apiKey) {
      const err = new Error(`No API key provided for ${provider}. Please configure it in Settings.`);
      if (onError) onError(err);
      return;
    }

    this.currentAbortController = new AbortController();
    const signal = this.currentAbortController.signal;

    try {
      if (provider === 'gemini') {
        try {
          await this._streamGemini({ model, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError });
        } catch (err) {
          if (err.message && (err.message.includes('404') || err.message.includes('not found') || err.message.includes('no longer available') || err.message.includes('not supported for generateContent'))) {
            const fallbackModel = (model === 'gemini-3.6-flash') ? 'gemini-3.7-flash' : 'gemini-3.6-flash';
            console.warn(`Gemini model ${model} failed with 404. Automatically switching to verified fallback: ${fallbackModel}`);
            window.StorageManager.setActiveModel('gemini', fallbackModel);
            await this._streamGemini({ model: fallbackModel, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError });
            return;
          }
          throw err;
        }
      } else if (provider === 'groq') {
        try {
          await this._streamGroq({ model, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError });
        } catch (err) {
          if (err.message && (err.message.includes('404') || err.message.includes('400') || err.message.includes('decommissioned') || err.message.includes('does not exist'))) {
            const fallbackModel = (model === 'llama-3.3-70b-versatile') ? 'llama-3.1-8b-instant' : 'llama-3.3-70b-versatile';
            console.warn(`Groq model ${model} issue (${err.message}). Automatically switching to verified fallback: ${fallbackModel}`);
            window.StorageManager.setActiveModel('groq', fallbackModel);
            await this._streamGroq({ model: fallbackModel, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError });
            return;
          }
          throw err;
        }
      } else if (provider === 'openrouter') {
        try {
          await this._streamOpenRouter({ model, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError });
        } catch (err) {
          if (err.message && (err.message.includes('404') || err.message.includes('does not exist'))) {
            const fallbackModel = 'google/gemini-2.0-flash-exp:free';
            console.warn(`OpenRouter model ${model} failed. Falling back to: ${fallbackModel}`);
            window.StorageManager.setActiveModel('openrouter', fallbackModel);
            await this._streamOpenRouter({ model: fallbackModel, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError });
            return;
          }
          throw err;
        }
      } else {
        throw new Error(`Unsupported provider: ${provider}`);
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Stream aborted by user');
        if (onFinish) onFinish();
      } else {
        console.error('API Stream Error:', err);
        if (onError) onError(err);
      }
    } finally {
      this.currentAbortController = null;
    }
  }

  /**
   * Google Gemini Streaming implementation
   */
  async _streamGemini({ model, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError }) {
    const formattedContents = [];

    messages.forEach(msg => {
      const role = msg.role === 'assistant' ? 'model' : 'user';
      const parts = [];

      if (msg.text) {
        parts.push({ text: msg.text });
      }

      if (msg.image && msg.image.data) {
        let base64Data = msg.image.data;
        let mimeType = msg.image.mimeType || 'image/jpeg';

        if (base64Data.includes(';base64,')) {
          const split = base64Data.split(';base64,');
          mimeType = split[0].replace('data:', '');
          base64Data = split[1];
        }

        parts.push({
          inlineData: {
            mimeType: mimeType,
            data: base64Data
          }
        });
      }

      if (parts.length > 0) {
        formattedContents.push({ role, parts });
      }
    });

    const requestBody = {
      contents: formattedContents
    };

    if (systemPrompt && systemPrompt.trim()) {
      requestBody.systemInstruction = {
        parts: [{ text: systemPrompt.trim() }]
      };
    }

    let cleanModel = model ? model.trim() : 'gemini-3.6-flash';
    if (cleanModel.startsWith('models/')) {
      cleanModel = cleanModel.replace('models/', '');
    }
    if (cleanModel === 'gemini-2.5-flash' || cleanModel === 'gemini-2.0-flash') {
      cleanModel = 'gemini-3.6-flash';
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:streamGenerateContent?alt=sse&key=${apiKey.trim()}`;

    const response = await this.resilientFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody),
      signal: signal
    });

    if (!response.ok) {
      let errorDetail = '';
      try {
        const errorJson = await response.json();
        errorDetail = errorJson.error ? errorJson.error.message : JSON.stringify(errorJson);
      } catch (e) {
        errorDetail = await response.text();
      }
      throw new Error(`Gemini API Error (${response.status}): ${errorDetail || response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullText = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ')) {
          const jsonStr = trimmed.substring(6).trim();
          if (jsonStr) {
            try {
              const data = JSON.parse(jsonStr);
              if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
                for (const part of data.candidates[0].content.parts) {
                  if (part.text) {
                    fullText += part.text;
                    if (onChunk) onChunk(part.text, fullText);
                  }
                }
              }
            } catch (err) {
              console.warn('Could not parse Gemini SSE JSON chunk:', jsonStr, err);
            }
          }
        }
      }
    }

    if (onFinish) onFinish(fullText);
  }

  /**
   * Groq Streaming implementation
   */
  async _streamGroq({ model, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError }) {
    const formattedMessages = [];

    if (systemPrompt && systemPrompt.trim()) {
      formattedMessages.push({
        role: 'system',
        content: systemPrompt.trim()
      });
    }

    messages.forEach(msg => {
      const role = msg.role === 'assistant' ? 'assistant' : 'user';

      if (msg.image && msg.image.data) {
        const contentList = [];
        if (msg.text) {
          contentList.push({ type: 'text', text: msg.text });
        }
        contentList.push({
          type: 'image_url',
          image_url: {
            url: msg.image.data
          }
        });
        formattedMessages.push({ role, content: contentList });
      } else {
        formattedMessages.push({ role, content: msg.text || '' });
      }
    });

    const endpoint = 'https://api.groq.com/openai/v1/chat/completions';

    const response = await this.resilientFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`
      },
      body: JSON.stringify({
        model: model,
        messages: formattedMessages,
        stream: true
      }),
      signal: signal
    });

    if (!response.ok) {
      let errorDetail = '';
      try {
        const errorJson = await response.json();
        errorDetail = errorJson.error ? errorJson.error.message : JSON.stringify(errorJson);
      } catch (e) {
        errorDetail = await response.text();
      }
      throw new Error(`Groq API Error (${response.status}): ${errorDetail || response.statusText}`);
    }

    await this._readOpenAiSseStream(response.body, onChunk, onFinish);
  }

  /**
   * OpenRouter Streaming implementation
   */
  async _streamOpenRouter({ model, apiKey, messages, systemPrompt, signal, onChunk, onFinish, onError }) {
    const formattedMessages = [];

    if (systemPrompt && systemPrompt.trim()) {
      formattedMessages.push({
        role: 'system',
        content: systemPrompt.trim()
      });
    }

    messages.forEach(msg => {
      const role = msg.role === 'assistant' ? 'assistant' : 'user';

      if (msg.image && msg.image.data) {
        const contentList = [];
        if (msg.text) {
          contentList.push({ type: 'text', text: msg.text });
        }
        contentList.push({
          type: 'image_url',
          image_url: {
            url: msg.image.data
          }
        });
        formattedMessages.push({ role, content: contentList });
      } else {
        formattedMessages.push({ role, content: msg.text || '' });
      }
    });

    const endpoint = 'https://openrouter.ai/api/v1/chat/completions';

    const response = await this.resilientFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`,
        'HTTP-Referer': window.location.origin || 'http://localhost:8000',
        'X-Title': 'NexusAI Chatbot'
      },
      body: JSON.stringify({
        model: model,
        messages: formattedMessages,
        stream: true
      }),
      signal: signal
    });

    if (!response.ok) {
      let errorDetail = '';
      try {
        const errorJson = await response.json();
        errorDetail = errorJson.error ? errorJson.error.message : JSON.stringify(errorJson);
      } catch (e) {
        errorDetail = await response.text();
      }
      throw new Error(`OpenRouter API Error (${response.status}): ${errorDetail || response.statusText}`);
    }

    await this._readOpenAiSseStream(response.body, onChunk, onFinish);
  }

  /**
   * Helper to fetch live models from provider
   */
  async fetchLiveModels(provider, apiKey) {
    if (!apiKey) throw new Error('API key is required to fetch models');

    if (provider === 'groq') {
      const resp = await this.resilientFetch('https://api.groq.com/openai/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey.trim()}` }
      });
      if (!resp.ok) throw new Error(`Could not fetch Groq models (${resp.status})`);
      const data = await resp.json();
      return (data.data || [])
        .filter(m => m.active !== false && !/whisper|distil-whisper|tts/i.test(m.id))
        .map(m => ({
          id: m.id,
          name: m.id + (/vision/i.test(m.id) ? ' (Vision)' : ''),
          vision: /vision/i.test(m.id),
          description: `Groq LPU high speed model: ${m.id}`
        }));
    }

    if (provider === 'gemini') {
      const resp = await this.resilientFetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey.trim()}`);
      if (!resp.ok) throw new Error(`Could not fetch Gemini models (${resp.status})`);
      const data = await resp.json();
      return (data.models || [])
        .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map(m => {
          const cleanId = m.name.replace('models/', '');
          return {
            id: cleanId,
            name: m.displayName || cleanId,
            vision: !/text/i.test(cleanId),
            description: m.description || 'Google Gemini model'
          };
        });
    }

    if (provider === 'openrouter') {
      const resp = await this.resilientFetch('https://openrouter.ai/api/v1/models');
      if (!resp.ok) throw new Error(`Could not fetch OpenRouter models (${resp.status})`);
      const data = await resp.json();
      return (data.data || []).slice(0, 30).map(m => ({
        id: m.id,
        name: m.name || m.id,
        vision: /vision|omni|image|4o|gemini|claude/i.test(m.id),
        description: m.description || m.name
      }));
    }

    return [];
  }

  /**
   * Helper to parse OpenAI-compatible SSE streams
   */
  async _readOpenAiSseStream(body, onChunk, onFinish) {
    const reader = body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullText = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ')) {
          const jsonStr = trimmed.substring(6).trim();
          if (jsonStr === '[DONE]') {
            continue;
          }
          if (jsonStr) {
            try {
              const data = JSON.parse(jsonStr);
              if (data.choices && data.choices[0] && data.choices[0].delta) {
                const delta = data.choices[0].delta.content || '';
                if (delta) {
                  fullText += delta;
                  if (onChunk) onChunk(delta, fullText);
                }
              }
            } catch (err) {
              console.warn('Could not parse OpenAI SSE JSON chunk:', jsonStr, err);
            }
          }
        }
      }
    }

    if (onFinish) onFinish(fullText);
  }
}

window.ApiClient = ApiClient;

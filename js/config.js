/**
 * NexusAI - Provider and Model Configurations
 */

const PROVIDER_CONFIG = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    badge: 'Gemini',
    color: 'var(--accent-gemini)',
    keyUrl: 'https://aistudio.google.com/app/apikey',
    placeholder: 'AIzaSy...',
    models: [
      { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash (Recommended)', vision: true, description: 'Google official latest multimodal model for vision & text.' },
      { id: 'gemini-3.7-flash', name: 'Gemini 3.7 Flash', vision: true, description: 'Next-generation high performance multimodal model.' },
      { id: 'gemini-3.6-pro', name: 'Gemini 3.6 Pro', vision: true, description: 'Deep reasoning & advanced coding model.' }
    ],
    defaultModel: 'gemini-3.6-flash'
  },
  groq: {
    id: 'groq',
    name: 'Groq',
    badge: 'Groq LPU',
    color: 'var(--accent-groq)',
    keyUrl: 'https://console.groq.com/keys',
    placeholder: 'gsk_...',
    models: [
      { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile (Recommended)', vision: false, description: 'Current production-standard 70B reasoning model on Groq LPUs.' },
      { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant (Ultra Fast)', vision: false, description: 'Production low-latency instant response model.' },
      { id: 'llama-3.3-70b-specdec', name: 'Llama 3.3 70B Speculative', vision: false, description: 'High throughput speculative decoding 70B model.' },
      { id: 'llama-3.2-11b-vision-preview', name: 'Llama 3.2 11B Vision (Multimodal)', vision: true, description: 'Multimodal vision & text understanding at lightning speed.' },
      { id: 'llama-3.2-90b-vision-preview', name: 'Llama 3.2 90B Vision (Multimodal)', vision: true, description: 'High parameter vision model.' },
      { id: 'gemma2-9b-it', name: 'Gemma 2 9B IT', vision: false, description: 'Google open model on Groq hardware.' },
      { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B 32k', vision: false, description: 'MoE model with 32k context window.' },
      { id: 'deepseek-r1-distill-llama-70b', name: 'DeepSeek R1 Distill 70B', vision: false, description: 'High reasoning DeepSeek R1 distilled on Llama 70B.' }
    ],
    defaultModel: 'llama-3.3-70b-versatile'
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    badge: 'OpenRouter',
    color: 'var(--accent-openrouter)',
    keyUrl: 'https://openrouter.ai/keys',
    placeholder: 'sk-or-v1-...',
    models: [
      { id: 'google/gemini-2.0-flash-exp:free', name: 'Gemini 2.0 Flash (100% Free)', vision: true, description: 'Google experimental multimodal model - Free.' },
      { id: 'google/gemini-3.6-flash', name: 'Gemini 3.6 Flash', vision: true, description: 'Google latest multimodal model via OpenRouter.' },
      { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B Instruct', vision: false, description: 'Top-tier open-source reasoning model.' },
      { id: 'openai/gpt-4o', name: 'OpenAI GPT-4o', vision: true, description: 'Omni flagship vision & text model from OpenAI.' },
      { id: 'openai/gpt-4o-mini', name: 'OpenAI GPT-4o Mini', vision: true, description: 'Affordable, fast multimodal assistant.' }
    ],
    defaultModel: 'google/gemini-2.0-flash-exp:free'
  }
};

window.PROVIDER_CONFIG = PROVIDER_CONFIG;

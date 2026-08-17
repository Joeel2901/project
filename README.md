# NexusAI - Multi-Provider AI Chatbot

A clean, modern, zero-backend ChatGPT-style AI Chatbot supporting **Google Gemini**, **Groq**, and **OpenRouter** with real streaming responses, image upload for vision models, and local chat history.

## Features

- **ChatGPT-Style Dark Modern UI**: Responsive sidebar, markdown rendering, syntax-highlighted code blocks with one-click copy.
- **Multi-Provider Support**: Switch seamlessly between **Google Gemini**, **Groq**, and **OpenRouter**.
- **Real-Time Streaming**: Live token-by-token streaming responses with stop generation button.
- **Vision & Image Support**: Attach or paste images to vision-capable models (e.g. Gemini 2.5 Flash, Llama 3.2 Vision, GPT-4o, Claude 3.5 Sonnet).
- **Vision Capability Warning**: Clear visual indicator & warning banner if an image is attached while a text-only model is selected, with a one-click button to switch to a vision model.
- **API Key Management**: Secure client-side storage (`localStorage`) with options to enter, save, view, and delete keys per provider.
- **Local Chat History**: Persistent conversations stored in browser `localStorage` with session switcher, new chat, and delete functions.
- **Zero Heavy Runtime Needed**: Runs purely in modern browsers served via Python's built-in HTTP server.

## How to Run

1. Run the local server:
   ```cmd
   python server.py
   ```
   Or double-click `start.bat`.

2. Open your browser at:
   `http://localhost:8000`

3. Click **Settings** (gear icon) in the bottom-left or top-right:
   - Select your provider (**Google Gemini**, **Groq**, or **OpenRouter**).
   - Enter your API Key and click **Save Key**.
   - Select or customize your model.

4. Start chatting or drop images into the chat!

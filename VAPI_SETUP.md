# VAPI AI Voice Assistant Setup Guide

## What is VAPI?
VAPI is a voice AI platform that allows you to add voice conversations to your app. Users can speak to an AI assistant and get voice responses in real-time.

## Setup Steps

### 1. Create a VAPI Account
1. Go to https://vapi.ai
2. Sign up for a free account
3. Verify your email

### 2. Get Your API Keys
1. Login to your VAPI dashboard
2. Go to **Settings** → **API Keys**
3. Copy your **Public Key** (starts with something like `pk_...`)

### 3. Create an Assistant
1. In the VAPI dashboard, go to **Assistants**
2. Click **Create New Assistant**
3. Configure your assistant:
   - **Name**: Currency Tracker Helper
   - **First Message**: "Hi! I'm your Currency Tracker assistant. How can I help you today?"
   - **System Prompt**: 
     ```
     You are a helpful AI assistant for the Currency Tracker mobile app. 
     You help users understand how to:
     - Convert currencies using real-time exchange rates
     - Track their daily and monthly expenses
     - View expense summaries and charts
     - Manage their budgets
     - Delete or edit expenses
     
     Be friendly, concise, and helpful. Keep responses under 30 seconds.
     ```
   - **Model**: Choose GPT-4 or GPT-3.5-turbo (based on your preference)
   - **Voice**: Choose a voice you like (e.g., "alloy", "echo", "nova")

4. Click **Save** and copy the **Assistant ID**

### 4. Update Your App

Open `HelpSupportScreen.js` and update these values:

```javascript
const VAPI_PUBLIC_KEY = 'your_vapi_public_key_here'; // Replace with your actual public key
const VAPI_ASSISTANT_ID = 'your_assistant_id_here';  // Replace with your actual assistant ID
```

Example:
```javascript
const VAPI_PUBLIC_KEY = 'pk_abc123xyz789'; 
const VAPI_ASSISTANT_ID = 'asst_def456uvw012';
```

### 5. Test Your Voice Assistant

1. Run your app: `npx expo start`
2. Navigate to **Help & Support** from the drawer menu
3. Tap **Start Voice Call**
4. Grant microphone permissions when prompted
5. Start talking to the AI assistant!

## How It Works

1. **User taps "Start Voice Call"** → VAPI initializes the connection
2. **User speaks** → Voice is converted to text and sent to the AI
3. **AI responds** → Response is converted to voice and played back
4. **Real-time conversation** → Users can have a natural conversation

## Features

- ✅ Real-time voice interaction
- ✅ Visual status indicators (Listening, Processing, AI speaking)
- ✅ Animated microphone button
- ✅ Pulse effect when call is active
- ✅ Sample questions to help users get started

## Troubleshooting

### "Setup Required" alert appears
- Make sure you've replaced the placeholder keys with your actual VAPI keys

### Microphone not working
- Check app permissions in device settings
- On web, allow microphone access when prompted

### No voice response
- Check your VAPI dashboard to ensure you have credits
- Verify the Assistant ID is correct
- Check your internet connection

## Pricing

VAPI offers:
- **Free tier**: Limited minutes for testing
- **Paid plans**: Pay per minute of conversation

Check https://vapi.ai/pricing for current rates.

## Support

For VAPI-specific issues:
- Documentation: https://docs.vapi.ai
- Discord: https://discord.gg/vapi
- Email: support@vapi.ai

For app issues, use the Contact screen in the app.

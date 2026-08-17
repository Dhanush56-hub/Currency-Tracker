# 🎤 AssemblyAI Voice Notes Setup Guide

## What is AssemblyAI?

AssemblyAI is a powerful speech-to-text API that converts your voice recordings into accurate text transcriptions. Our Voice Notes feature uses AssemblyAI to:

- 📝 **Transcribe voice notes** with high accuracy
- 👥 **Identify speakers** in recordings 
- 🎯 **Add punctuation** and proper formatting
- 🌍 **Detect language** automatically
- 😊 **Analyze sentiment** of your notes
- 🏷️ **Extract entities** like dates, names, and amounts

## 🚀 Quick Setup (5 minutes)

### Step 1: Create AssemblyAI Account
1. Visit [assemblyai.com](https://www.assemblyai.com)
2. Click **"Sign Up"** (it's free!)
3. Verify your email address

### Step 2: Get Your API Key
1. Login to your [AssemblyAI Dashboard](https://www.assemblyai.com/dashboard)
2. Look for **"API Keys"** in the sidebar
3. Copy your API key (starts with a long string of characters)

### Step 3: Add API Key to App
1. Open the file: `config/assemblyAIConfig.js`
2. Find this line:
   ```javascript
   API_KEY: 'your_assemblyai_api_key_here',
   ```
3. Replace `'your_assemblyai_api_key_here'` with your actual API key:
   ```javascript
   API_KEY: 'your_actual_api_key_here',
   ```

### Step 4: Test Voice Notes
1. Run your app: `npm start`
2. Open the **Voice Notes** screen from the menu
3. Tap the **microphone button** to record
4. Speak clearly for a few seconds
5. Tap **stop** and watch the transcription appear!

## 💰 Pricing

### Free Tier
- ✅ **3 hours** of audio transcription per month
- ✅ All features included
- ✅ Perfect for personal use

### Paid Plans
- 💵 **$0.00065** per second (~$2.34 per hour)
- 🚀 **Pay as you use** - no monthly commitment
- 📊 **Detailed usage analytics**

## 🔧 Features in Our Voice Notes

### Basic Features
- 🎤 **High-quality recording** (supports .m4a, .mp3, .wav)
- 📱 **Cross-platform** (iOS, Android, Web)
- 💾 **Local storage** of notes
- 🔄 **Auto-sync** with your account

### AI-Powered Features
- 📝 **Accurate transcription** with 95%+ accuracy
- 👥 **Speaker identification** ("Speaker A said...")
- 🎯 **Smart punctuation** and capitalization
- 🌍 **Auto language detection**
- 😊 **Sentiment analysis** (positive/negative/neutral)
- 🏷️ **Entity extraction** (dates, names, amounts)
- 💡 **Smart categorization** for expenses

### Smart Expense Integration
- 💰 **Auto-detect amounts** mentioned in voice notes
- 🏪 **Suggest categories** based on speech content
- 📅 **Extract dates** and times automatically
- 🧾 **Generate expense entries** from voice descriptions

## 🎯 Usage Tips

### For Best Transcription Quality:
1. **Speak clearly** and at normal pace
2. **Use a quiet environment** when possible
3. **Hold phone close** to your mouth (6-12 inches)
4. **Avoid background noise** like TV or music
5. **Pause briefly** between different thoughts

### Smart Voice Commands:
- *"Add expense fifty dollars for groceries"*
- *"Note: bought coffee for 4.50 at Starbucks"*  
- *"Remind me I spent 25 on gas yesterday"*
- *"Lunch meeting cost 32 dollars total"*

## 🔍 Troubleshooting

### "API Key not configured" error
- ✅ Check that you've updated `config/assemblyAIConfig.js`
- ✅ Make sure API key doesn't have quotes inside quotes
- ✅ Restart your development server after changes

### Transcription not working
- ✅ Check your internet connection
- ✅ Verify API key is valid in AssemblyAI dashboard
- ✅ Ensure you have free credits/balance
- ✅ Check if audio file is supported format

### Audio recording fails
- ✅ Grant microphone permissions to the app
- ✅ Check if microphone is being used by other apps
- ✅ Try recording a shorter test clip first

### Poor transcription accuracy
- ✅ Speak more clearly and slowly
- ✅ Reduce background noise
- ✅ Check microphone is not obstructed
- ✅ Use headphones with built-in mic if available

## 📚 Additional Resources

### AssemblyAI Documentation
- [API Reference](https://www.assemblyai.com/docs/)
- [Transcription Guide](https://www.assemblyai.com/docs/getting-started/transcribing-your-first-file)
- [Speaker Labels](https://www.assemblyai.com/docs/speech-to-text/speaker-labels)

### Community & Support
- [Discord Community](https://discord.gg/assemblyai)
- [GitHub Issues](https://github.com/AssemblyAI-Examples)
- [Email Support](mailto:support@assemblyai.com)

### Sample Code & Examples
- [Node.js Examples](https://github.com/AssemblyAI-Examples/assemblyai-node-sdk)
- [React Native Integration](https://www.assemblyai.com/docs/guides/react-native)
- [Real-time Transcription](https://www.assemblyai.com/docs/speech-to-text/real-time)

## 🎉 Advanced Features (Coming Soon)

- 🔄 **Real-time transcription** as you speak
- 🌐 **Multi-language support** (50+ languages)
- 🤖 **AI summaries** of long voice notes
- 📊 **Voice analytics** (speaking pace, tone)
- 🔗 **Integration with calendar** and reminders
- 📈 **Expense trends** from voice patterns

---

**Need help?** Contact us through the app's Help & Support screen or reach out to AssemblyAI support directly!
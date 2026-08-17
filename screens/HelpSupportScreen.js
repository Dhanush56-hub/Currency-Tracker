import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Animated, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';

// Only import WebView for non-web platforms
let WebView = null;
if (Platform.OS !== 'web') {
  WebView = require('react-native-webview').WebView;
}

const HelpSupportScreen = () => {
  const [isCallActive, setIsCallActive] = useState(false);
  const [callStatus, setCallStatus] = useState('Ready to help');
  const [vapiInstance, setVapiInstance] = useState(null);
  const [isVapiLoaded, setIsVapiLoaded] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const webViewRef = useRef(null);
  const recognitionRef = useRef(null);
  const isWeb = Platform.OS === 'web';

  // VAPI Configuration
  const VAPI_PUBLIC_KEY = 'b19c18a1-87e9-4034-b636-d149705a8554'; // Provided VAPI public key
  const VAPI_ASSISTANT_ID = 'e245aa29-72f2-42c5-bd07-638d949fb352'; // Provided VAPI assistant ID

  // Inline assistant configuration (fallback if assistant ID doesn't work)
  const assistantConfig = {
    name: "Currency Tracker Assistant",
    firstMessage: "Hi! I'm your Currency Tracker assistant. How can I help you today?",
    transcriber: {
      provider: "deepgram",
      model: "nova-2",
      language: "en-US",
    },
    voice: {
      provider: "playht",
      voiceId: "jennifer",
    },
    model: {
      provider: "openai",
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are a helpful AI assistant for the Currency Tracker mobile app. 
You help users understand how to:
- Convert currencies using real-time exchange rates
- Track their daily and monthly expenses
- View expense summaries and charts
- Manage their budgets
- Delete or edit expenses

Be friendly, concise, and helpful. Keep responses short and clear.`
        }
      ],
    },
  };

  // Load VAPI SDK for web
  useEffect(() => {
    if (isWeb && !isVapiLoaded) {
      // Load the VAPI Web SDK
      const loadVapi = async () => {
        try {
          // Try importing via dynamic import for bundled version
          const vapiModule = await import('@vapi-ai/web');
          const VapiClass = vapiModule.default || vapiModule.Vapi;
          
          if (VapiClass) {
            const vapi = new VapiClass(VAPI_PUBLIC_KEY);
            setupVapiEventHandlers(vapi);
            setVapiInstance(vapi);
            setIsVapiLoaded(true);
            setCallStatus('Ready to help');
            console.log('VAPI initialized successfully');
          }
        } catch (importError) {
          console.log('Dynamic import failed, trying script load:', importError);
          // Fallback to script loading
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/@vapi-ai/web@2.0.0/dist/vapi.iife.js';
          script.async = true;
          script.onload = () => {
            console.log('VAPI SDK script loaded');
            setTimeout(() => {
              if (window.Vapi) {
                const vapi = new window.Vapi(VAPI_PUBLIC_KEY);
                setupVapiEventHandlers(vapi);
                setVapiInstance(vapi);
                setIsVapiLoaded(true);
                setCallStatus('Ready to help');
              } else {
                console.error('VAPI not found on window');
                setCallStatus('Failed to load voice assistant');
              }
            }, 100);
          };
          script.onerror = (error) => {
            console.error('Failed to load VAPI SDK:', error);
            setCallStatus('Failed to load voice assistant');
          };
          document.head.appendChild(script);
        }
      };
      
      loadVapi();
    }
  }, [isWeb]);

  const setupVapiEventHandlers = (vapi) => {
    vapi.on('call-start', () => {
      console.log('Call started');
      setIsCallActive(true);
      setCallStatus('Connected - Speak now!');
    });

    vapi.on('call-end', () => {
      console.log('Call ended');
      setIsCallActive(false);
      setCallStatus('Call ended');
      setTimeout(() => setCallStatus('Ready to help'), 2000);
    });

    vapi.on('speech-start', () => {
      console.log('User started speaking');
      setCallStatus('Listening...');
    });

    vapi.on('speech-end', () => {
      console.log('User stopped speaking');
      setCallStatus('Processing...');
    });

    vapi.on('message', (message) => {
      console.log('VAPI message:', message);
      if (message.type === 'transcript') {
        if (message.role === 'assistant') {
          setCallStatus('AI is responding...');
        } else if (message.role === 'user') {
          setCallStatus('Processing your question...');
        }
      } else if (message.type === 'function-call') {
        console.log('Function call:', message);
      } else if (message.type === 'hang') {
        console.log('Call hanging up');
      }
    });

    vapi.on('volume-level', (volume) => {
      // Optional: can use this to show audio level indicator
    });

    vapi.on('error', (error) => {
      console.error('VAPI error:', error);
      setIsCallActive(false);
      setCallStatus('Error: ' + (error?.message || 'Connection failed'));
    });
  };

  const startWebVapiCall = async () => {
    // Use browser's built-in speech recognition (free, no API needed)
    if (isWeb) {
      // Preload voices
      if ('speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
      }
      
      const browserRecognitionStarted = startBrowserSpeechRecognition();
      if (browserRecognitionStarted) {
        return;
      } else {
        setCallStatus('Voice recognition not available');
      }
    }
  };

  const endWebVapiCall = () => {
    // Immediately stop speech synthesis
    if (isWeb && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    if (vapiInstance) {
      console.log('Ending VAPI call');
      vapiInstance.stop();
    }
    // Also stop browser speech recognition if active
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setIsCallActive(false);
    setTranscript('');
    setAiResponse('');
    setCallStatus('Ready to help');
  };

  // Comprehensive AI response system for Currency Tracker app
  const getAIResponse = (question) => {
    const q = question.toLowerCase().trim();
    
    // Greetings
    if (q.match(/^(hello|hi|hey|good morning|good afternoon|good evening|howdy|greetings)/)) {
      return "Hello! I'm your Currency Tracker assistant. I can help you with converting currencies, tracking expenses, viewing summaries, setting budgets, and navigating the app. What would you like to know?";
    }
    
    // ===== CURRENCY CONVERTER =====
    if (q.includes('convert') || q.includes('currency') || q.includes('currencies') || q.includes('exchange') || q.includes('rate') || q.includes('forex') || q.includes('dollar') || q.includes('euro') || q.includes('rupee') || q.includes('pound') || q.includes('yen')) {
      if (q.includes('how many') || q.includes('what is') || q.includes('calculate')) {
        return "To calculate currency conversions, open the Currency Converter from the home screen. Enter your amount, select the source and target currencies, then tap Convert. The app uses real-time exchange rates.";
      }
      if (q.includes('where') || q.includes('find') || q.includes('open') || q.includes('access')) {
        return "The Currency Converter is on the home screen. Tap the Currency Converter card to open it.";
      }
      if (q.includes('accurate') || q.includes('reliable') || q.includes('real-time') || q.includes('update')) {
        return "Yes, the Currency Converter uses real-time exchange rates from reliable API sources. Rates are updated regularly to ensure accuracy.";
      }
      if (q.includes('work') || q.includes('use') || q.includes('how')) {
        return "To convert currency: 1) Open Currency Converter from home screen, 2) Enter the amount to convert, 3) Select source currency (like USD), 4) Select target currency (like EUR), 5) Tap Convert to see the result.";
      }
      if (q.includes('support') || q.includes('available') || q.includes('which') || q.includes('list')) {
        return "The Currency Converter supports major world currencies including USD, EUR, GBP, JPY, INR, AUD, CAD, CHF, CNY, and many more. Select from the dropdown to see all available options.";
      }
      return "The Currency Converter lets you convert between different currencies using real-time exchange rates. Open it from the home screen, enter an amount, select currencies, and tap Convert.";
    }
    
    // ===== EXPENSE TRACKER =====
    if (q.includes('expense') || q.includes('spending') || q.includes('spend') || q.includes('spent') || q.includes('purchase') || q.includes('bought') || q.includes('cost') || q.includes('pay') || q.includes('paid')) {
      if (q.includes('delete') || q.includes('remove') || q.includes('erase') || q.includes('clear')) {
        return "To delete an expense: Go to History, find the expense, and swipe left on it. A delete button will appear. Tap it to confirm deletion. This action cannot be undone.";
      }
      if (q.includes('edit') || q.includes('change') || q.includes('modify') || q.includes('update') || q.includes('correct')) {
        return "To edit an expense: Go to your expense history, tap on the expense you want to modify. You can update the amount, category, description, or date.";
      }
      if (q.includes('add') || q.includes('new') || q.includes('create') || q.includes('record') || q.includes('enter') || q.includes('log')) {
        return "To add an expense: 1) Open Expense Tracker from home, 2) Tap 'Add Expense', 3) Enter the amount, 4) Select a category (Food, Transport, etc.), 5) Add a description (optional), 6) Tap Save.";
      }
      if (q.includes('view') || q.includes('see') || q.includes('check') || q.includes('show') || q.includes('list')) {
        return "To view your expenses, go to the History screen from the drawer menu. You'll see all expenses organized by date. You can also see today's expenses in the Expense Tracker screen.";
      }
      if (q.includes('where') || q.includes('find') || q.includes('open') || q.includes('access')) {
        return "The Expense Tracker is on the home screen. Tap the Expense Tracker card to open it.";
      }
      if (q.includes('how') || q.includes('work') || q.includes('use') || q.includes('track')) {
        return "The Expense Tracker helps you record daily spending. Add expenses with amounts and categories, set budgets, and view your spending history. Access it from the home screen.";
      }
      return "The Expense Tracker records your daily spending by category. You can add, edit, delete expenses, set budgets, and view detailed history.";
    }
    
    // ===== ADD/CREATE =====
    if (q.includes('add') || q.includes('create') || q.includes('new') || q.includes('record') || q.includes('enter')) {
      return "To add a new expense: Open Expense Tracker, tap 'Add Expense', enter the amount, select a category, add a description, and tap Save. Your expense will be recorded immediately.";
    }
    
    // ===== MONTHLY SUMMARY =====
    if (q.includes('summary') || q.includes('summaries') || q.includes('monthly') || q.includes('report') || q.includes('chart') || q.includes('graph') || q.includes('statistic') || q.includes('analytics') || q.includes('analysis') || q.includes('overview') || q.includes('total')) {
      if (q.includes('where') || q.includes('find') || q.includes('open') || q.includes('access')) {
        return "The Monthly Summary is on the home screen. Tap the Monthly Summary card to view your spending analysis.";
      }
      if (q.includes('show') || q.includes('what') || q.includes('include') || q.includes('contain')) {
        return "The Monthly Summary shows: total spending for the month, breakdown by category with pie charts, daily spending trends, comparison with previous months, and your top spending categories.";
      }
      return "The Monthly Summary displays your spending patterns with charts. You can see total monthly expenses, category breakdown, trends, and compare with previous months. Access it from the home screen.";
    }
    
    // ===== DELETE/REMOVE =====
    if (q.includes('delete') || q.includes('remove') || q.includes('erase') || q.includes('clear')) {
      if (q.includes('account') || q.includes('profile')) {
        return "To delete your account, please contact support at support@currencytracker.com. We'll process your request and remove all associated data.";
      }
      if (q.includes('all') || q.includes('everything')) {
        return "To clear all expenses, go to Settings or contact support. Be careful - this action cannot be undone. Consider exporting your data first.";
      }
      return "To delete an expense: Go to History, find the expense, swipe left on it, and tap the delete button. To delete your account, contact support@currencytracker.com.";
    }
    
    // ===== BUDGET =====
    if (q.includes('budget') || q.includes('limit') || q.includes('goal') || q.includes('target') || q.includes('allowance')) {
      if (q.includes('set') || q.includes('create') || q.includes('add') || q.includes('how')) {
        return "To set a budget: Open Expense Tracker, look for the budget section, enter your daily or monthly spending limit, and save. The app will track your spending and alert you when approaching the limit.";
      }
      if (q.includes('change') || q.includes('edit') || q.includes('modify') || q.includes('update')) {
        return "To change your budget: Go to Expense Tracker, find the budget section, long-press on the amount to reset it, or tap to modify the limit.";
      }
      if (q.includes('reset') || q.includes('clear')) {
        return "To reset your budget, long-press on the assigned amount in the Expense Tracker. This will clear your current budget so you can set a new one.";
      }
      return "The budget feature helps you set daily or monthly spending limits. The app tracks your expenses against these limits and shows progress. Set it in the Expense Tracker screen.";
    }
    
    // ===== HISTORY =====
    if (q.includes('history') || q.includes('past') || q.includes('previous') || q.includes('old') || q.includes('record') || q.includes('transaction')) {
      if (q.includes('where') || q.includes('find') || q.includes('view') || q.includes('see') || q.includes('check')) {
        return "To view History: Open the drawer menu (tap the menu icon on top left), then tap 'History'. You'll see all your past expenses organized by date.";
      }
      if (q.includes('filter') || q.includes('search') || q.includes('sort')) {
        return "In the History screen, you can filter expenses by category or date range. Use the filter options at the top to find specific transactions.";
      }
      return "The History screen shows all your past expenses organized by date. Access it from the drawer menu. You can filter by category and date range.";
    }
    
    // ===== NAVIGATION/HOME =====
    if (q.includes('home') || q.includes('main') || q.includes('start') || q.includes('navigate') || q.includes('go to') || q.includes('menu') || q.includes('drawer')) {
      if (q.includes('menu') || q.includes('drawer') || q.includes('sidebar')) {
        return "To open the drawer menu, tap the menu icon (three lines) on the top left. It contains: Home, History, About Us, Contact, Help & Support, and Logout options.";
      }
      return "The Home screen shows three main features: Currency Converter, Expense Tracker, and Monthly Summary. Tap the menu icon on top left to access the drawer with more options.";
    }
    
    // ===== LOGIN/ACCOUNT =====
    if (q.includes('login') || q.includes('log in') || q.includes('sign in') || q.includes('signin') || q.includes('account') || q.includes('register') || q.includes('sign up') || q.includes('signup') || q.includes('create account')) {
      if (q.includes('forgot') || q.includes('reset') || q.includes('password')) {
        return "If you forgot your password, tap 'Forgot Password' on the login screen. Enter your email, and we'll send you a password reset link.";
      }
      if (q.includes('register') || q.includes('sign up') || q.includes('signup') || q.includes('create') || q.includes('new')) {
        return "To create an account: On the login screen, tap 'Register'. Enter your email and create a password. Your account will be created and you can start using the app immediately.";
      }
      return "Login with your email and password on the login screen. If you're new, tap 'Register' to create an account. Your data syncs securely with your account.";
    }
    
    // ===== LOGOUT =====
    if (q.includes('logout') || q.includes('log out') || q.includes('sign out') || q.includes('signout') || q.includes('exit')) {
      return "To logout: Open the drawer menu by tapping the menu icon on the top left, scroll down, and tap 'Logout'. You'll be returned to the login screen.";
    }
    
    // ===== DATA STORAGE =====
    if (q.includes('data') || q.includes('saved') || q.includes('stored') || q.includes('local') || q.includes('storage') || q.includes('save') || q.includes('keep') || q.includes('information')) {
      if (q.includes('delete') || q.includes('remove') || q.includes('clear')) {
        return "To delete your data, you can remove individual expenses from History. To delete all data, please contact support@currencytracker.com.";
      }
      if (q.includes('where') || q.includes('how')) {
        return "Your expense data is saved locally on your device using AsyncStorage. Account data is securely stored in Firebase. Data persists even when offline.";
      }
      if (q.includes('sync') || q.includes('cloud') || q.includes('backup')) {
        return "Your account credentials sync with Firebase. Expense data is stored locally for offline access. Cloud sync for expenses is coming in a future update.";
      }
      return "Yes, your data is saved locally on your device using AsyncStorage. This keeps your expenses available offline. Account info is secured through Firebase.";
    }
    
    // ===== PRIVACY/SECURITY =====
    if (q.includes('privacy') || q.includes('secure') || q.includes('security') || q.includes('safe') || q.includes('protect') || q.includes('private')) {
      return "Your data is secure. Expenses are stored locally on your device only. Account authentication uses Firebase security. We don't share personal information with third parties.";
    }
    
    // ===== OFFLINE =====
    if (q.includes('offline') || q.includes('internet') || q.includes('connection') || q.includes('wifi') || q.includes('network') || q.includes('without internet')) {
      return "Expense Tracker works offline - your data is saved locally. Currency Converter needs internet for real-time rates. Login requires internet connection.";
    }
    
    // ===== EXPORT/BACKUP =====
    if (q.includes('export') || q.includes('download') || q.includes('backup') || q.includes('share') || q.includes('send') || q.includes('transfer')) {
      return "Data export feature is coming in a future update. Currently, your expenses are stored locally on your device. Your account provides a basic backup.";
    }
    
    // ===== CATEGORIES =====
    if (q.includes('category') || q.includes('categories') || q.includes('type') || q.includes('classify') || q.includes('organize') || q.includes('group')) {
      if (q.includes('add') || q.includes('create') || q.includes('custom') || q.includes('new')) {
        return "The app includes preset categories: Food, Transport, Shopping, Entertainment, Bills, Health, Education, and Others. Custom categories are coming in a future update.";
      }
      if (q.includes('which') || q.includes('what') || q.includes('list') || q.includes('available')) {
        return "Available expense categories are: Food, Transport, Shopping, Entertainment, Bills, Health, Education, and Others. Select when adding an expense.";
      }
      return "Expenses are organized by categories: Food, Transport, Shopping, Entertainment, Bills, Health, Education, and Others. This helps you track where your money goes.";
    }
    
    // ===== ABOUT THE APP =====
    if (q.includes('about') || q.includes('what is this') || q.includes('what does') || q.includes('feature') || q.includes('purpose') || q.includes('description')) {
      return "Currency Tracker is your financial companion app. Features include: Currency Converter with real-time rates, Expense Tracker to record spending, Monthly Summary with charts, Budget management, and Expense History. Everything you need to manage your money!";
    }
    
    // ===== CONTACT/SUPPORT =====
    if (q.includes('contact') || q.includes('support') || q.includes('email') || q.includes('phone') || q.includes('reach') || q.includes('talk') || q.includes('call')) {
      return "Contact our support team at support@currencytracker.com. We're available Monday to Friday, 9 AM to 6 PM. You can also visit the Contact page from the drawer menu.";
    }
    
    // ===== HELP =====
    if (q.includes('help') || q.includes('assist') || q.includes('can you') || q.includes('how do i') || q.includes('need help')) {
      return "I can help with: Currency conversion, Adding/editing/deleting expenses, Viewing monthly summaries, Setting budgets, Viewing history, Account management, Data storage, and App navigation. What would you like to know?";
    }
    
    // ===== NOTIFICATIONS =====
    if (q.includes('notification') || q.includes('alert') || q.includes('remind') || q.includes('notify')) {
      return "The app can alert you when you're approaching your budget limit. Make sure notifications are enabled in your phone settings for the best experience.";
    }
    
    // ===== SETTINGS =====
    if (q.includes('setting') || q.includes('preference') || q.includes('option') || q.includes('configure') || q.includes('customize')) {
      return "App settings can be accessed from the drawer menu. You can manage your account, view about info, get help, and logout from there.";
    }
    
    // ===== LANGUAGE =====
    if (q.includes('language') || q.includes('translate') || q.includes('english') || q.includes('hindi')) {
      return "Currently the app is in English. Multi-language support is planned for a future update.";
    }
    
    // ===== UPDATE/VERSION =====
    if (q.includes('update') || q.includes('version') || q.includes('latest') || q.includes('new feature')) {
      return "Keep your app updated for the latest features and bug fixes. Check your app store for available updates.";
    }
    
    // ===== BUG/PROBLEM/ISSUE =====
    if (q.includes('bug') || q.includes('problem') || q.includes('issue') || q.includes('error') || q.includes('not working') || q.includes('crash') || q.includes('freeze')) {
      return "If you're experiencing issues, try: 1) Refresh the app, 2) Check your internet connection, 3) Clear app cache, 4) Update to latest version. If problems persist, contact support@currencytracker.com.";
    }
    
    // ===== THANKS =====
    if (q.includes('thank') || q.includes('thanks') || q.includes('appreciate') || q.includes('great') || q.includes('awesome') || q.includes('helpful')) {
      return "You're welcome! Happy to help. Is there anything else you'd like to know about the Currency Tracker app?";
    }
    
    // ===== GOODBYE =====
    if (q.includes('bye') || q.includes('goodbye') || q.includes('see you') || q.includes('later') || q.includes('done') || q.includes('that\' all')) {
      return "Goodbye! Feel free to ask me anytime you need help with the app. Have a great day!";
    }
    
    // ===== YES/NO RESPONSES =====
    if (q === 'yes' || q === 'yeah' || q === 'yep' || q === 'sure' || q === 'ok' || q === 'okay') {
      return "Great! What would you like to know about the Currency Tracker app?";
    }
    if (q === 'no' || q === 'nope' || q === 'nah') {
      return "Okay! If you have any questions later, feel free to ask. I'm here to help!";
    }
    
    // ===== DEFAULT - Smart fallback =====
    // Try to extract key topic from the question
    const topics = {
      'currency|convert|exchange|rate|dollar|euro': "For currency conversion, use the Currency Converter on the home screen. Enter amount, select currencies, tap Convert.",
      'expense|spend|money|cost|pay|track': "For expense tracking, use the Expense Tracker on the home screen. Add expenses with amounts and categories.",
      'budget|limit|goal': "For budgeting, open Expense Tracker and set your daily or monthly spending limits.",
      'history|past|record': "For expense history, open the drawer menu and tap History to see all past transactions.",
      'summary|report|chart|monthly': "For spending summaries, use Monthly Summary on the home screen to see charts and analysis.",
    };
    
    for (const [keywords, response] of Object.entries(topics)) {
      if (new RegExp(keywords).test(q)) {
        return response;
      }
    }
    
    return "I can help you with the Currency Tracker app! Ask me about: currency conversion, expense tracking, monthly summaries, budgets, expense history, account management, data storage, or app navigation. How can I assist you?";
  };

  // Speak text using browser's speech synthesis
  const speakResponse = (text) => {
    if (isWeb && 'speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      utterance.lang = 'en-US';
      
      // Wait for voices to load if needed
      const setVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          // Try to find a good English voice
          const englishVoice = voices.find(v => 
            v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Microsoft') || v.name.includes('Female'))
          ) || voices.find(v => v.lang.startsWith('en')) || voices[0];
          if (englishVoice) {
            utterance.voice = englishVoice;
          }
        }
      };
      
      setVoice();
      
      utterance.onstart = () => {
        console.log('Speech synthesis started');
        setCallStatus('AI is speaking...');
      };
      
      utterance.onend = () => {
        console.log('Speech synthesis ended');
        setCallStatus('Tap mic to ask another question');
      };
      
      utterance.onerror = (e) => {
        console.error('Speech synthesis error:', e);
        setCallStatus('Ready to help');
      };
      
      window.speechSynthesis.speak(utterance);
    }
  };

  // Start browser-based speech recognition as fallback
  const startBrowserSpeechRecognition = () => {
    if (!isWeb) return false;
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.error('Speech recognition not supported in this browser');
      window.alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return false;
    }

    // Stop any existing recognition and speech
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    
    // Cancel any ongoing speech
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false; // Only get final results for reliability
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log('Speech recognition started');
      setIsCallActive(true);
      setCallStatus('🎤 Listening... Speak now!');
    };

    recognition.onresult = (event) => {
      const result = event.results[0];
      if (result && result[0]) {
        const transcript = result[0].transcript;
        console.log('Recognized:', transcript, 'Confidence:', result[0].confidence);
        
        setTranscript(transcript);
        setCallStatus('Processing: "' + transcript + '"');
        
        // Generate and speak response
        setTimeout(() => {
          const response = getAIResponse(transcript);
          setAiResponse(response);
          speakResponse(response);
        }, 300);
      }
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'no-speech') {
        setCallStatus('No speech detected. Tap mic to try again.');
      } else if (event.error === 'not-allowed') {
        setCallStatus('Microphone access denied');
        window.alert('Please allow microphone access to use voice assistant.');
      } else if (event.error === 'aborted') {
        // User cancelled, do nothing
      } else {
        setCallStatus('Error: ' + event.error);
      }
      setIsCallActive(false);
    };

    recognition.onend = () => {
      console.log('Speech recognition ended');
      // Don't automatically restart - let user tap button again
    };

    recognitionRef.current = recognition;
    
    try {
      recognition.start();
      return true;
    } catch (e) {
      console.error('Failed to start recognition:', e);
      window.alert('Failed to start voice recognition. Please try again.');
      return false;
    }
  };

  useEffect(() => {
    if (isCallActive) {
      // Pulse animation when call is active
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isCallActive]);

  const handleVapiMessage = (event) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      
      switch (message.type) {
        case 'call-start':
          setIsCallActive(true);
          setCallStatus('Connected - Ask me anything!');
          break;
        case 'call-end':
          setIsCallActive(false);
          setCallStatus('Call ended');
          setTimeout(() => setCallStatus('Ready to help'), 2000);
          break;
        case 'speech-start':
          setCallStatus('Listening...');
          break;
        case 'speech-end':
          setCallStatus('Processing...');
          break;
        case 'message':
          setCallStatus('AI is speaking...');
          break;
        case 'error':
          setIsCallActive(false);
          setCallStatus('Error occurred');
          Alert.alert('Error', message.error || 'An error occurred with the voice assistant');
          break;
      }
    } catch (error) {
      console.log('VAPI message parse error:', error);
    }
  };

  const startVapiCall = () => {
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        startCall();
        true;
      `);
    }
  };

  const endVapiCall = () => {
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        endCall();
        true;
      `);
    }
  };

  const vapiHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <script src="https://cdn.jsdelivr.net/npm/@vapi-ai/web@latest/dist/index.js"></script>
      <style>
        body { margin: 0; padding: 0; }
      </style>
    </head>
    <body>
      <script>
        let vapi = null;
        let isCallActive = false;

        function initVapi() {
          vapi = new Vapi('${VAPI_PUBLIC_KEY}');

          vapi.on('call-start', () => {
            isCallActive = true;
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'call-start' }));
          });

          vapi.on('call-end', () => {
            isCallActive = false;
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'call-end' }));
          });

          vapi.on('speech-start', () => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'speech-start' }));
          });

          vapi.on('speech-end', () => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'speech-end' }));
          });

          vapi.on('message', (message) => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'message', data: message }));
          });

          vapi.on('error', (error) => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', error: error.message }));
          });
        }

        function startCall() {
          if (!vapi) initVapi();
          if (!isCallActive) {
            vapi.start('${VAPI_ASSISTANT_ID}');
          }
        }

        function endCall() {
          if (vapi && isCallActive) {
            vapi.stop();
          }
        }

        // Initialize on load
        initVapi();
      </script>
    </body>
    </html>
  `;

  const toggleCall = () => {
    if (VAPI_PUBLIC_KEY === 'your_vapi_public_key_here') {
      Alert.alert(
        'Setup Required',
        'Please add your VAPI public key and assistant ID in the code to enable voice assistant.',
        [{ text: 'OK' }]
      );
      return;
    }

    if (isCallActive) {
      if (isWeb) {
        endWebVapiCall();
      } else {
        endVapiCall();
      }
    } else {
      if (isWeb) {
        startWebVapiCall();
      } else {
        startVapiCall();
      }
    }
  };

  return (
    <LinearGradient
      colors={['#000000', '#ffffff']}
      style={styles.container}
    >
      {/* Hidden WebView for VAPI (mobile only) */}
      {!isWeb && WebView && (
        <WebView
          ref={webViewRef}
          source={{ html: vapiHTML }}
          style={{ height: 0, width: 0 }}
          onMessage={handleVapiMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          mediaPlaybackRequiresUserAction={false}
        />
      )}

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.mainTitle}>❓ Help & Support</Text>

        {/* Voice AI Assistant Section */}
        <View style={styles.vapiSection}>
          <LinearGradient
            colors={isCallActive ? ['#4CAF50', '#45a049'] : ['#2196F3', '#1976D2']}
            style={styles.vapiCard}
          >
            <View style={styles.vapiHeader}>
              <Ionicons name="mic-circle" size={40} color="#fff" />
              <Text style={styles.vapiTitle}> Voice Assistant</Text>
            </View>
            
            <Text style={styles.vapiDescription}>
              Talk to our Voice assistant for instant help! Ask questions about the app, currency conversion, expense tracking, or anything else.
            </Text>

            <View style={styles.statusContainer}>
              <View style={[styles.statusDot, { backgroundColor: isCallActive ? '#4CAF50' : '#4CAF50' }]} />
              <Text style={styles.statusText}>
                {callStatus}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.callButton}
              onPress={toggleCall}
              activeOpacity={0.8}
            >
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <LinearGradient
                  colors={isCallActive ? ['#f44336', '#d32f2f'] : ['#fff', '#f5f5f5']}
                  style={styles.callButtonGradient}
                >
                  <Ionicons 
                    name={isCallActive ? "stop-circle" : "mic"} 
                    size={32} 
                    color={isCallActive ? "#fff" : "#2196F3"} 
                  />
                </LinearGradient>
              </Animated.View>
              <Text style={[styles.callButtonText, { color: isCallActive ? '#fff' : '#fff' }]}>
                {isCallActive ? 'Tap to Stop' : 'Tap to Speak'}
              </Text>
            </TouchableOpacity>

            {/* Display transcript and response */}
            {(transcript || aiResponse) && (
              <View style={styles.conversationContainer}>
                {transcript && (
                  <View style={styles.userMessage}>
                    <Text style={styles.messageLabel}>You said:</Text>
                    <Text style={styles.messageText}>"{transcript}"</Text>
                  </View>
                )}
                {aiResponse && (
                  <View style={styles.aiMessage}>
                    <Text style={styles.messageLabel}>AI Response:</Text>
                    <Text style={styles.messageText}>{aiResponse}</Text>
                  </View>
                )}
              </View>
            )}

            <View style={styles.tipsContainer}>
              <Text style={styles.tipsTitle}>💡 Try asking:</Text>
              <Text style={styles.tipText}>• "How do I convert currency?"</Text>
              <Text style={styles.tipText}>• "How do I track my expenses?"</Text>
              <Text style={styles.tipText}>• "How do I view my monthly summary?"</Text>
              <Text style={styles.tipText}>• "How do I delete an expense?"</Text>
            </View>
          </LinearGradient>
        </View>

      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 10,
  },
  vapiSection: {
    marginBottom: 20,
  },
  vapiCard: {
    borderRadius: 20,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  vapiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  vapiTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 12,
  },
  vapiDescription: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 20,
    marginBottom: 15,
    opacity: 0.95,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  callButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 50,
    padding: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  callButtonGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  callButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  tipsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    padding: 15,
    marginTop: 10,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 13,
    color: '#fff',
    marginBottom: 4,
    opacity: 0.9,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 20,
  },
  conversationContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 15,
    marginTop: 10,
    marginBottom: 10,
  },
  userMessage: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  aiMessage: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 8,
    padding: 10,
  },
  messageLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
    opacity: 0.8,
  },
  messageText: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 20,
  },
});

export default HelpSupportScreen;

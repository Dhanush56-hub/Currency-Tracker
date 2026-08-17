import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, KeyboardAvoidingView, Platform, Animated, Modal
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { auth, db } from './firebaseConfig';
import { collection, addDoc, getDocs, deleteDoc, doc, query, where, onSnapshot, updateDoc, Timestamp } from 'firebase/firestore';

// Conditional imports for voice functionality
let Audio = null;
let AssemblyAI = null;

try {
  if (Platform.OS !== 'web') {
    Audio = require('expo-av').Audio;
  }
  const assemblyaiModule = require('assemblyai');
  AssemblyAI = assemblyaiModule.AssemblyAI;
} catch (error) {
  console.log('Voice dependencies not available:', error.message);
}

const ExpenseTracker = ({ navigation }) => {
  const [assignedDailyAmount, setAssignedDailyAmount] = useState('');
  const [assignedMonthlyAmount, setAssignedMonthlyAmount] = useState('');
  const [storedAssignedDailyAmount, setStoredAssignedDailyAmount] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ visible: false, title: '', message: '', onConfirm: null });
  const [storedAssignedMonthlyAmount, setStoredAssignedMonthlyAmount] = useState(null);
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [sessionStart, setSessionStart] = useState(null);
  const [activeMode, setActiveMode] = useState('daily'); // 'daily' | 'monthly'
  
  // Function to switch mode and clear inputs
  const switchMode = (mode) => {
    setActiveMode(mode);
    // Clear input fields when switching modes
    setCategory('');
    setAmount('');
    setNote('');
  };
  
  // Voice recording states
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isWebRecording, setIsWebRecording] = useState(false);
  
  const assemblyAIClient = useRef(null);
  const webRecognitionRef = useRef(null);
  
  // AssemblyAI Configuration
  const ASSEMBLYAI_CONFIG = {
    API_KEY: 'your_assemblyai_api_key_here',
    TRANSCRIPTION_CONFIG: {
      speaker_labels: false,
      punctuate: true,
      format_text: true,
      language_detection: true,
    }
  };
  
  const validateAPIKey = (apiKey) => {
    return apiKey && apiKey !== 'your_assemblyai_api_key_here' && apiKey.length > 20;
  };

  // Smart icon mapping based on category keywords
  const getCategoryIcon = (category) => {
    const lowerCategory = category.toLowerCase();
    
    // Food & Dining
    if (lowerCategory.includes('food') || lowerCategory.includes('restaurant') || 
        lowerCategory.includes('dining') || lowerCategory.includes('lunch') || 
        lowerCategory.includes('dinner') || lowerCategory.includes('breakfast') ||
        lowerCategory.includes('snack') || lowerCategory.includes('meal') ||
        lowerCategory.includes('coffee') || lowerCategory.includes('tea') ||
        lowerCategory.includes('pizza') || lowerCategory.includes('burger') ||
        lowerCategory.includes('egg') || lowerCategory.includes('gravy') ||
        lowerCategory.includes('mutta')) {
      return { icon: 'restaurant', type: 'MaterialIcons', color: '#FF6B35' };
    }
    
    // Travel & Transportation
    if (lowerCategory.includes('travel') || lowerCategory.includes('transport') || 
        lowerCategory.includes('car') || lowerCategory.includes('bus') || 
        lowerCategory.includes('taxi') || lowerCategory.includes('uber') ||
        lowerCategory.includes('flight') || lowerCategory.includes('train') ||
        lowerCategory.includes('metro') || lowerCategory.includes('fuel') ||
        lowerCategory.includes('gas') || lowerCategory.includes('petrol')) {
      return { icon: 'car-sport', type: 'Ionicons', color: '#4ECDC4' };
    }
    
    // Shopping & Retail
    if (lowerCategory.includes('shopping') || lowerCategory.includes('clothes') || 
        lowerCategory.includes('fashion') || lowerCategory.includes('mall') || 
        lowerCategory.includes('store') || lowerCategory.includes('retail') ||
        lowerCategory.includes('shoes') || lowerCategory.includes('accessories') ||
        lowerCategory.includes('bag') || lowerCategory.includes('dress') ||
        lowerCategory.includes('facewash') || lowerCategory.includes('tshirt') ||
        lowerCategory.includes('shirt')) {
      return { icon: 'shopping-bag', type: 'FontAwesome5', color: '#E74C3C' };
    }
    
    // Bills & Utilities
    if (lowerCategory.includes('bill') || lowerCategory.includes('electric') || 
        lowerCategory.includes('water') || lowerCategory.includes('internet') || 
        lowerCategory.includes('phone') || lowerCategory.includes('utility') ||
        lowerCategory.includes('rent') || lowerCategory.includes('maintenance') ||
        lowerCategory.includes('insurance') || lowerCategory.includes('recharge')) {
      return { icon: 'receipt', type: 'MaterialIcons', color: '#9B59B6' };
    }
    
    // Entertainment
    if (lowerCategory.includes('entertainment') || lowerCategory.includes('movie') || 
        lowerCategory.includes('game') || lowerCategory.includes('music') || 
        lowerCategory.includes('concert') || lowerCategory.includes('party') ||
        lowerCategory.includes('fun') || lowerCategory.includes('leisure')) {
      return { icon: 'movie', type: 'MaterialIcons', color: '#F39C12' };
    }
    
    // Health & Medical
    if (lowerCategory.includes('health') || lowerCategory.includes('medical') || 
        lowerCategory.includes('doctor') || lowerCategory.includes('hospital') || 
        lowerCategory.includes('medicine') || lowerCategory.includes('pharmacy') ||
        lowerCategory.includes('dental') || lowerCategory.includes('clinic')) {
      return { icon: 'medical-services', type: 'MaterialIcons', color: '#27AE60' };
    }
    
    // Education
    if (lowerCategory.includes('education') || lowerCategory.includes('school') || 
        lowerCategory.includes('course') || lowerCategory.includes('book') || 
        lowerCategory.includes('study') || lowerCategory.includes('tuition') ||
        lowerCategory.includes('learning') || lowerCategory.includes('college') ||
        lowerCategory.includes('exam') || lowerCategory.includes('fess')) {
      return { icon: 'school', type: 'MaterialIcons', color: '#3498DB' };
    }
    
    // Groceries
    if (lowerCategory.includes('grocery') || lowerCategory.includes('market') || 
        lowerCategory.includes('vegetable') || lowerCategory.includes('fruit') ||
        lowerCategory.includes('supermarket') || lowerCategory.includes('provisions')) {
      return { icon: 'local-grocery-store', type: 'MaterialIcons', color: '#2ECC71' };
    }
    
    // Gym & Fitness
    if (lowerCategory.includes('gym') || lowerCategory.includes('fitness') || 
        lowerCategory.includes('exercise') || lowerCategory.includes('sport') ||
        lowerCategory.includes('yoga') || lowerCategory.includes('workout') ||
        lowerCategory.includes('track') || lowerCategory.includes('turf') ||
        lowerCategory.includes('fee')) {
      return { icon: 'fitness-center', type: 'MaterialIcons', color: '#E67E22' };
    }
    
    // Default category
    return { icon: 'folder', type: 'MaterialIcons', color: '#95A5A6' };
  };

  const renderIcon = (iconData) => {
    const { icon, type, color } = iconData;
    const size = 20;
    
    switch (type) {
      case 'MaterialIcons':
        return <MaterialIcons name={icon} size={size} color={color} />;
      case 'Ionicons':
        return <Ionicons name={icon} size={size} color={color} />;
      case 'FontAwesome5':
        return <FontAwesome5 name={icon} size={size} color={color} />;
      default:
        return <MaterialIcons name="folder" size={size} color={color} />;
    }
  };

  useEffect(() => {
    let unsubscribeFirestore = null;
    
    const loadData = async () => {
      try {
        const user = auth.currentUser;
        if (!user) {
          console.log('No user logged in');
          return;
        }
        
        const userEmail = user.email;
        console.log('Loading data for user:', userEmail);
        
        // Load assigned amounts from Firestore first, then fallback to AsyncStorage
        try {
          const budgetRef = collection(db, 'budgets');
          const qDaily = query(budgetRef, where('userEmail', '==', userEmail), where('type', '==', 'daily'));
          const qMonthly = query(budgetRef, where('userEmail', '==', userEmail), where('type', '==', 'monthly'));
          
          const dailySnapshot = await getDocs(qDaily);
          const monthlySnapshot = await getDocs(qMonthly);
          
          if (!dailySnapshot.empty) {
            const dailyAmount = dailySnapshot.docs[0].data().amount;
            setStoredAssignedDailyAmount(dailyAmount);
            await AsyncStorage.setItem(`assignedDailyAmount_${userEmail}`, dailyAmount.toString());
          } else {
            // Fallback to AsyncStorage
            const storedDaily = await AsyncStorage.getItem(`assignedDailyAmount_${userEmail}`);
            if (storedDaily !== null) setStoredAssignedDailyAmount(parseFloat(storedDaily));
          }
          
          if (!monthlySnapshot.empty) {
            const monthlyAmount = monthlySnapshot.docs[0].data().amount;
            setStoredAssignedMonthlyAmount(monthlyAmount);
            await AsyncStorage.setItem(`assignedMonthlyAmount_${userEmail}`, monthlyAmount.toString());
          } else {
            // Fallback to AsyncStorage
            const storedMonthly = await AsyncStorage.getItem(`assignedMonthlyAmount_${userEmail}`);
            if (storedMonthly !== null) setStoredAssignedMonthlyAmount(parseFloat(storedMonthly));
          }
        } catch (error) {
          console.error('Error loading budgets from Firestore:', error);
          // Fallback to AsyncStorage on error
          const storedDaily = await AsyncStorage.getItem(`assignedDailyAmount_${userEmail}`);
          const storedMonthly = await AsyncStorage.getItem(`assignedMonthlyAmount_${userEmail}`);
          if (storedDaily !== null) setStoredAssignedDailyAmount(parseFloat(storedDaily));
          if (storedMonthly !== null) setStoredAssignedMonthlyAmount(parseFloat(storedMonthly));
        }
        
        if (storedAssignedMonthlyAmount && !storedAssignedDailyAmount) {
          setActiveMode('monthly');
        } else if (storedAssignedDailyAmount) {
          setActiveMode('daily');
        }
        
        // Load expenses from Firestore with real-time listener
        const expensesRef = collection(db, 'expenses');
        const q = query(expensesRef, where('userEmail', '==', userEmail));
        
        console.log('Setting up Firestore listener for user:', userEmail);
        
        unsubscribeFirestore = onSnapshot(q, async (querySnapshot) => {
          const allExpenses = [];
          querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            console.log('Firestore expense doc:', docSnap.id, data);
            allExpenses.push({ ...data, firestoreId: docSnap.id });
          });
          
          console.log('✅ Loaded expenses from Firestore:', allExpenses.length);
          
          // Check for session markers to filter expenses for tracker view
          const dailySessionStart = await AsyncStorage.getItem(`daily_session_start_${userEmail}`);
          const monthlySessionStart = await AsyncStorage.getItem(`monthly_session_start_${userEmail}`);
          
          // Filter expenses based on session markers
          const filteredExpenses = allExpenses.filter(expense => {
            if (expense.period === 'daily' && dailySessionStart) {
              return expense.date >= parseInt(dailySessionStart);
            }
            if (expense.period === 'monthly' && monthlySessionStart) {
              return expense.date >= parseInt(monthlySessionStart);
            }
            // Show all expenses if no session marker exists
            return true;
          });
          
          setExpenses(filteredExpenses);
          console.log('Set filtered expenses for tracker:', filteredExpenses.length);
        }, (error) => {
          console.error('❌ Firestore listener error:', error);
          Alert.alert('Error', 'Failed to load expenses: ' + error.message);
        });
        
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };
    
    // Initialize voice functionality
    const initializeVoice = async () => {
      // Initialize AssemblyAI client
      if (AssemblyAI && validateAPIKey(ASSEMBLYAI_CONFIG.API_KEY)) {
        assemblyAIClient.current = new AssemblyAI({
          apiKey: ASSEMBLYAI_CONFIG.API_KEY,
        });
      }
      
      // Setup audio mode for mobile
      if (Audio && Platform.OS !== 'web') {
        try {
          await Audio.setAudioModeAsync({
            allowsRecordingIOS: true,
            playsInSilentModeIOS: true,
            playThroughEarpieceAndroid: false,
            staysActiveInBackground: true,
          });
        } catch (error) {
          console.error('Failed to setup audio mode:', error);
        }
      }
    };
    
    loadData();
    initializeVoice();
    
    // Cleanup function
    return () => {
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  }, []);

  const saveData = async (newExpenses, newAssignedAmount = null, newAssignedDailyAmount = null, newAssignedMonthlyAmount = null) => {
    try {
      const userEmail = await AsyncStorage.getItem('userEmail');
      
      // Save expenses if provided
      if (newExpenses) {
        await AsyncStorage.setItem(`expenses_${userEmail}`, JSON.stringify(newExpenses));
      }
      
      if (newAssignedDailyAmount !== null) {
        await AsyncStorage.setItem(`assignedDailyAmount_${userEmail}`, newAssignedDailyAmount.toString());
      }
      if (newAssignedMonthlyAmount !== null) {
        await AsyncStorage.setItem(`assignedMonthlyAmount_${userEmail}`, newAssignedMonthlyAmount.toString());
      }
    } catch (error) {
      console.log('Error saving data:', error);
    }
  };

  const handleAssignDailyAmount = async () => {
    const val = parseFloat(assignedDailyAmount);
    if (!isNaN(val) && val > 0) {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert('Error', 'Please login first');
        return;
      }
      
      setStoredAssignedDailyAmount(val);
      
      // Save to AsyncStorage
      await AsyncStorage.setItem(`assignedDailyAmount_${user.email}`, val.toString());
      
      // Save to Firestore
      try {
        const budgetRef = collection(db, 'budgets');
        const q = query(budgetRef, where('userEmail', '==', user.email), where('type', '==', 'daily'));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          // Create new budget document
          await addDoc(collection(db, 'budgets'), {
            userEmail: user.email,
            userId: user.uid,
            type: 'daily',
            amount: val,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        } else {
          // Update existing budget
          const docId = querySnapshot.docs[0].id;
          await updateDoc(doc(db, 'budgets', docId), {
            amount: val,
            updatedAt: new Date().toISOString()
          });
        }
        console.log('✅ Daily budget saved to Firestore');
      } catch (error) {
        console.error('Error saving daily budget:', error);
      }
      
      setAssignedDailyAmount('');
    } else {
      Alert.alert('Enter a valid daily amount');
    }
  };

  const handleAssignMonthlyAmount = async () => {
    const val = parseFloat(assignedMonthlyAmount);
    if (!isNaN(val) && val > 0) {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert('Error', 'Please login first');
        return;
      }
      
      setStoredAssignedMonthlyAmount(val);
      
      // Save to AsyncStorage
      await AsyncStorage.setItem(`assignedMonthlyAmount_${user.email}`, val.toString());
      
      // Save to Firestore
      try {
        const budgetRef = collection(db, 'budgets');
        const q = query(budgetRef, where('userEmail', '==', user.email), where('type', '==', 'monthly'));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          // Create new budget document
          await addDoc(collection(db, 'budgets'), {
            userEmail: user.email,
            userId: user.uid,
            type: 'monthly',
            amount: val,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        } else {
          // Update existing budget
          const docId = querySnapshot.docs[0].id;
          await updateDoc(doc(db, 'budgets', docId), {
            amount: val,
            updatedAt: new Date().toISOString()
          });
        }
        console.log('✅ Monthly budget saved to Firestore');
      } catch (error) {
        console.error('Error saving monthly budget:', error);
      }
      
      setAssignedMonthlyAmount('');
    } else {
      Alert.alert('Enter a valid monthly amount');
    }
  };

  const handleAddExpense = async () => {
    const parsedAmount = parseFloat(amount);
    console.log('Adding expense:', { category, amount: parsedAmount, note, activeMode });
    
    // Validate inputs
    if (!category || category.trim() === '') {
      Alert.alert('Validation Error', 'Please enter a category name');
      return;
    }
    
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid amount');
      return;
    }
    
    const user = auth.currentUser;
    if (!user) {
      Alert.alert('Error', 'Please login to add expenses');
      return;
    }
    
    const now = Date.now();
    const currentDate = new Date();
    const newExpense = {
      id: now,
      category: category.trim(),
      amount: parsedAmount,
      note: note.trim(),
      date: now,
      period: activeMode,
      userEmail: user.email,
      userId: user.uid,
      createdAt: Timestamp.fromDate(currentDate),
      expiresAt: Timestamp.fromDate(new Date(currentDate.getTime() + (365 * 24 * 60 * 60 * 1000))) // Expires in 1 year
    };
    
    console.log('New expense created with period:', newExpense.period, 'activeMode:', activeMode);
    
    // Save to Firestore
    try {
      console.log('💾 Saving expense to Firestore:', newExpense);
      
      // Save to expenses collection (deletable by user, auto-delete after 1 year)
      const docRef = await addDoc(collection(db, 'expenses'), newExpense);
      console.log('✅ Expense saved to Firestore with ID:', docRef.id);
      
      // Also save to history collection (permanent for 1 month, cannot be deleted by user)
      try {
        const historyExpense = {
          ...newExpense,
          expenseId: docRef.id,
          historyExpiresAt: Timestamp.fromDate(new Date(currentDate.getTime() + (30 * 24 * 60 * 60 * 1000))) // Auto-delete after 1 month
        };
        console.log('💾 Saving to expenseHistory collection:', historyExpense);
        const historyRef = await addDoc(collection(db, 'expenseHistory'), historyExpense);
        console.log('✅ Expense saved to history with ID:', historyRef.id);
      } catch (historyError) {
        console.error('❌ Error saving to history:', historyError);
        Alert.alert('Warning', 'Expense saved but history failed: ' + historyError.message);
      }
      
      // Clear input fields
      setCategory('');
      setAmount('');
      setNote('');
      
      Alert.alert('Success', `${activeMode} expense added: ${category} ₹${parsedAmount}`);
    } catch (error) {
      console.error('Error saving expense:', error);
      Alert.alert('Error', 'Failed to save expense: ' + error.message);
    }
  };

  const handleDeleteExpense = async (id, firestoreId) => {
    try {
      console.log('🗑️ DELETE CLICKED - ID:', id, 'Firestore ID:', firestoreId);
      
      // Find the expense being deleted
      const expenseToDelete = expenses.find(item => item.id === id);
      console.log('Expense to delete:', expenseToDelete);
      
      if (!expenseToDelete) {
        console.error('❌ Expense not found in list');
        Alert.alert('Error', 'Expense not found');
        return;
      }
      
      if (!firestoreId) {
        console.error('❌ Missing Firestore ID');
        Alert.alert('Error', 'Cannot delete: Missing Firestore ID');
        return;
      }
      
      // Delete from Firestore
      console.log('🗑️ Deleting from Firestore, ID:', firestoreId);
      await deleteDoc(doc(db, 'expenses', firestoreId));
      console.log('✅ Expense deleted from Firestore successfully');
      Alert.alert('Deleted', `Removed: ${expenseToDelete.category} ₹${expenseToDelete.amount}`);
      
    } catch (error) {
      console.error('Error deleting expense:', error);
      Alert.alert('Error', 'Failed to delete expense: ' + error.message);
    }
  };

  // Voice recording functions
  const parseExpenseFromTranscript = (text) => {
    const lowerText = text.toLowerCase();
    console.log('Parsing transcript:', text);
    
    // Extract amount (look for numbers with currency symbols or keywords)
    const amountRegex = /(?:(?:amount|cost|price|spend|spent|rupees?|rs\.?)\s*(?:is|of|was)?\s*)?(?:rs\.?\s*)?(\d+(?:\.\d{1,2})?)/i;
    const amountMatch = lowerText.match(amountRegex);
    const extractedAmount = amountMatch ? amountMatch[1] : '';
    
    // Extract category (common expense categories)
    const categoryKeywords = {
      'food': ['food', 'meal', 'lunch', 'dinner', 'breakfast', 'restaurant', 'eating', 'snack'],
      'transport': ['transport', 'taxi', 'uber', 'bus', 'train', 'metro', 'travel', 'fuel', 'gas', 'petrol'],
      'shopping': ['shopping', 'clothes', 'dress', 'shoes', 'mall', 'store', 'buy', 'bought', 'purchase'],
      'bills': ['bill', 'electricity', 'water', 'internet', 'phone', 'rent', 'utility'],
      'entertainment': ['movie', 'entertainment', 'game', 'music', 'party', 'fun'],
      'health': ['medicine', 'doctor', 'hospital', 'medical', 'pharmacy', 'health'],
      'groceries': ['grocery', 'vegetables', 'fruits', 'market', 'provisions'],
      'education': ['education', 'book', 'course', 'school', 'tuition'],
      'gym': ['gym', 'fitness', 'exercise', 'sports']
    };
    
    let extractedCategory = '';
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        extractedCategory = category.charAt(0).toUpperCase() + category.slice(1);
        break;
      }
    }
    
    // Extract note (everything that's not amount or category-related)
    let extractedNote = text;
    if (amountMatch) {
      extractedNote = extractedNote.replace(amountMatch[0], '').trim();
    }
    // Remove category keywords from note
    if (extractedCategory) {
      const categoryLower = extractedCategory.toLowerCase();
      const keywords = categoryKeywords[categoryLower] || [];
      keywords.forEach(keyword => {
        const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
        extractedNote = extractedNote.replace(regex, '').trim();
      });
    }
    // Clean up extra words
    extractedNote = extractedNote.replace(/\b(for|spent|on|is|was|rupees?|rs\.?)\b/gi, '').trim();
    extractedNote = extractedNote.replace(/\s+/g, ' ').trim();
    
    return {
      amount: extractedAmount,
      category: extractedCategory,
      note: extractedNote || 'Voice expense'
    };
  };

  const startVoiceRecording = async () => {
    // Web Speech API for browser
    if (Platform.OS === 'web') {
      startWebSpeechRecognition();
      return;
    }

    // Native audio recording for mobile
    if (!Audio) {
      Alert.alert('Not Available', 
        Platform.OS === 'web' 
          ? 'Voice recording not available on web. Please use mobile app.' 
          : 'Audio recording is not available on this platform.'
      );
      return;
    }

    try {
      // Request permissions
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please enable microphone access to use voice input.');
        return;
      }

      // Prepare recording
      const recordingOptions = {
        android: {
          extension: '.m4a',
          outputFormat: Audio?.RECORDING_OPTION_ANDROID_OUTPUT_FORMAT_MPEG_4,
          audioEncoder: Audio?.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_AAC,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio?.RECORDING_OPTION_IOS_OUTPUT_FORMAT_MPEG4AAC,
          audioQuality: Audio?.RECORDING_OPTION_IOS_AUDIO_QUALITY_HIGH,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
      };

      const { recording: newRecording } = await Audio.Recording.createAsync(recordingOptions);
      setRecording(newRecording);
      setIsRecording(true);

    } catch (error) {
      console.error('Failed to start recording:', error);
      Alert.alert('Error', 'Failed to start recording. Please try again.');
    }
  };

  const stopVoiceRecording = async () => {
    // Stop web speech recognition
    if (Platform.OS === 'web' && isWebRecording) {
      stopWebSpeechRecognition();
      return;
    }

    // Stop native recording
    try {
      setIsRecording(false);
      setIsTranscribing(true);

      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      
      // Transcribe with AssemblyAI or fallback
      await transcribeAndParseExpense(uri);

      setRecording(null);
    } catch (error) {
      console.error('Failed to stop recording:', error);
      Alert.alert('Error', 'Failed to process recording.');
      setIsTranscribing(false);
    }
  };

  const startWebSpeechRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      Alert.alert('Not Supported', 'Speech recognition is not supported in this browser.');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    
    recognition.onstart = () => {
      setIsWebRecording(true);
      setIsRecording(true);
    };
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      console.log('Web speech transcript:', transcript);
      
      // Parse and populate fields
      const parsed = parseExpenseFromTranscript(transcript);
      setAmount(parsed.amount);
      setCategory(parsed.category);
      setNote(parsed.note);
      
      setIsWebRecording(false);
      setIsRecording(false);
    };
    
    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      Alert.alert('Error', 'Speech recognition failed. Please try again.');
      setIsWebRecording(false);
      setIsRecording(false);
    };
    
    recognition.onend = () => {
      setIsWebRecording(false);
      setIsRecording(false);
    };
    
    webRecognitionRef.current = recognition;
    recognition.start();
  };

  const stopWebSpeechRecognition = () => {
    if (webRecognitionRef.current) {
      webRecognitionRef.current.stop();
    }
    setIsWebRecording(false);
    setIsRecording(false);
  };

  const transcribeAndParseExpense = async (audioUri) => {
    if (!assemblyAIClient.current) {
      // Fallback: Just show message to user
      Alert.alert('Voice Input', 'Please speak your expense details like: "Food 150 rupees lunch at restaurant"');
      setIsTranscribing(false);
      return;
    }

    try {
      const config = {
        audio_url: audioUri,
        ...ASSEMBLYAI_CONFIG.TRANSCRIPTION_CONFIG,
      };

      const transcript = await assemblyAIClient.current.transcripts.create(config);
      
      // Poll for completion
      let finalTranscript = transcript;
      while (finalTranscript.status !== 'completed' && finalTranscript.status !== 'error') {
        await new Promise(resolve => setTimeout(resolve, 1000));
        finalTranscript = await assemblyAIClient.current.transcripts.get(transcript.id);
      }

      if (finalTranscript.status === 'error') {
        throw new Error(finalTranscript.error);
      }

      const transcribedText = finalTranscript.text || '';
      console.log('AssemblyAI transcript:', transcribedText);
      
      if (transcribedText) {
        // Parse and populate fields
        const parsed = parseExpenseFromTranscript(transcribedText);
        setAmount(parsed.amount);
        setCategory(parsed.category);
        setNote(parsed.note);
        
        Alert.alert('Success', 'Voice input processed! Please review and add the expense.');
      } else {
        Alert.alert('No Speech Detected', 'Please try speaking more clearly.');
      }

    } catch (error) {
      console.error('Transcription error:', error);
      Alert.alert('Error', 'Failed to process voice input. Please try again.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleVoiceInput = () => {
    if (isRecording) {
      stopVoiceRecording();
    } else {
      startVoiceRecording();
    }
  };

  const handleNewTrack = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert('Error', 'Please login first');
      return;
    }

    // Show confirmation alert
    setConfirmDialog({
      visible: true,
      title: 'Start New Track?',
      message: `This will clear the ${activeMode} assigned amount and expense list. The monthly summary will remain intact.`,
      onConfirm: async () => {
        try {
          const userEmail = user.email;
          const now = Date.now();
          
          // Clear the form fields
          setCategory('');
          setAmount('');
          setNote('');
          
          // Clear the assigned amount for the active mode
          if (activeMode === 'daily') {
            setStoredAssignedDailyAmount(null);
            await AsyncStorage.removeItem(`assignedDailyAmount_${userEmail}`);
            
            // Delete from Firestore
            const budgetRef = collection(db, 'budgets');
            const q = query(budgetRef, where('userEmail', '==', userEmail), where('type', '==', 'daily'));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
              const docId = querySnapshot.docs[0].id;
              await deleteDoc(doc(db, 'budgets', docId));
            }
            
            // Set new session marker to filter old expenses
            await AsyncStorage.setItem(`daily_session_start_${userEmail}`, now.toString());
          } else if (activeMode === 'monthly') {
            setStoredAssignedMonthlyAmount(null);
            await AsyncStorage.removeItem(`assignedMonthlyAmount_${userEmail}`);
            
            // Delete from Firestore
            const budgetRef = collection(db, 'budgets');
            const q = query(budgetRef, where('userEmail', '==', userEmail), where('type', '==', 'monthly'));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
              const docId = querySnapshot.docs[0].id;
              await deleteDoc(doc(db, 'budgets', docId));
            }
            
            // Set new session marker to filter old expenses
            await AsyncStorage.setItem(`monthly_session_start_${userEmail}`, now.toString());
          }
          
          console.log(`🆕 New ${activeMode} track started - session marker set to ${now}`);
          Alert.alert('Success', `New ${activeMode} track started!`);
        } catch (error) {
          console.error('Error starting new track:', error);
          Alert.alert('Error', 'Failed to start new track: ' + error.message);
        }
        setConfirmDialog({ visible: false, title: '', message: '', onConfirm: null, onCancel: null });
      },
      onCancel: () => {
        setConfirmDialog({ visible: false, title: '', message: '', onConfirm: null, onCancel: null });
      }
    });
  };

  // Compute daily and monthly spent
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).getTime();
  
  // Calculate spending totals (keep date filtering for spending calculations only)
  const dailySpent = expenses
    .filter(item => item.period === 'daily' && item.date >= startOfDay)
    .reduce((sum, item) => sum + item.amount, 0);
  const monthlySpent = expenses
    .filter(item => item.period === 'monthly' && item.date >= startOfMonth)
    .reduce((sum, item) => sum + item.amount, 0);
    
  const remainingDaily = storedAssignedDailyAmount ? (storedAssignedDailyAmount - dailySpent).toFixed(2) : '0.00';
  const remainingMonthly = storedAssignedMonthlyAmount ? (storedAssignedMonthlyAmount - monthlySpent).toFixed(2) : '0.00';
  
  // Budget alert calculations
  const getBudgetStatus = (spent, budget) => {
    if (!budget || budget === 0) return { color: '#4CAF50', percentage: 0, message: '' };
    
    const percentage = (spent / budget) * 100;
    
    if (percentage >= 100) {
      return {
        color: '#F44336',
        percentage: percentage,
        message: '🚨 Budget Exceeded!',
        icon: '⚠️'
      };
    } else if (percentage >= 80) {
      return {
        color: '#FFC107',
        percentage: percentage,
        message: '⚠️ Warning: 80% spent',
        icon: '⚠️'
      };
    } else {
      return {
        color: '#4CAF50',
        percentage: percentage,
        message: '✅ On Track',
        icon: '✓'
      };
    }
  };
  
  const dailyBudgetStatus = getBudgetStatus(dailySpent, storedAssignedDailyAmount);
  const monthlyBudgetStatus = getBudgetStatus(monthlySpent, storedAssignedMonthlyAmount);
  
  // Show ALL expenses for current mode (remove date filtering for visibility)
  const visibleExpenses = expenses.filter(item => {
    console.log(`Checking expense: ${item.category} - period: ${item.period}, activeMode: ${activeMode}`);
    return item.period === activeMode;
  });
  
  console.log('Debug info:', {
    totalExpenses: expenses.length,
    activeMode: activeMode,
    visibleExpenses: visibleExpenses.length,
    dailyExpensesCount: expenses.filter(e => e.period === 'daily').length,
    monthlyExpensesCount: expenses.filter(e => e.period === 'monthly').length,
    expensesData: expenses.map(e => ({ id: e.id, category: e.category, period: e.period, amount: e.amount }))
  });

  const renderRightActions = (progress, dragX, item) => {
    console.log('🔍 Render delete button for item:', { id: item.id, firestoreId: item.firestoreId, category: item.category });
    const scale = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [1, 0],
      extrapolate: 'clamp',
    });
    return (
      <TouchableOpacity 
        onPress={() => {
          console.log('🗑️ Delete button pressed!', item.id, item.firestoreId);
          handleDeleteExpense(item.id, item.firestoreId);
        }} 
        style={styles.deleteButton}
      >
        <Animated.Text style={[styles.deleteText, { transform: [{ scale }] }]}>🗑 Delete</Animated.Text>
      </TouchableOpacity>
    );
  };

  // Circular Progress Component
  const CircularProgress = ({ percentage, size = 120, strokeWidth = 12, color }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const progress = Math.min(percentage, 100);
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
      <View style={{ width: size, height: size, position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
        {/* Background Circle */}
        <View style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: strokeWidth,
          borderColor: '#E0E0E0',
        }} />
        
        {/* Progress Circle */}
        <View style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: strokeWidth,
          borderColor: color,
          borderRightColor: 'transparent',
          borderBottomColor: 'transparent',
          transform: [
            { rotate: `${(progress * 3.6) - 90}deg` }
          ]
        }} />
        
        {/* Percentage Text */}
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: color }}>
            {progress.toFixed(0)}%
          </Text>
          <Text style={{ fontSize: 12, color: '#666' }}>spent</Text>
        </View>
      </View>
    );
  };

  const renderContent = () => (
    <>
      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[styles.toggleButton, activeMode === 'daily' && styles.toggleButtonActive]}
          onPress={() => switchMode('daily')}
        >
          <Text style={[styles.toggleText, activeMode === 'daily' && styles.toggleTextActive]}>Daily</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleButton, activeMode === 'monthly' && styles.toggleButtonActive]}
          onPress={() => switchMode('monthly')}
        >
          <Text style={[styles.toggleText, activeMode === 'monthly' && styles.toggleTextActive]}>Monthly</Text>
        </TouchableOpacity>
      </View>

      {activeMode === 'daily' ? (
        <>
          {storedAssignedDailyAmount === null ? (
            <View style={styles.card}>
              <TextInput
                placeholder="Enter Daily Budget"
                keyboardType="numeric"
                style={styles.input}
                value={assignedDailyAmount}
                onChangeText={setAssignedDailyAmount}
              />
              <TouchableOpacity style={styles.button} onPress={handleAssignDailyAmount}>
                <Ionicons name="wallet" size={20} color="#fff" />
                <Text style={styles.buttonText}>  Assign Daily Amount</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.summaryCard}>
              <View style={styles.budgetHeader}>
                <View>
                  <Text style={styles.budgetTitle}>Daily Budget</Text>
                  {dailyBudgetStatus.message && (
                    <Text style={[styles.budgetAlert, { color: dailyBudgetStatus.color }]}>
                      {dailyBudgetStatus.message}
                    </Text>
                  )}
                </View>
                <CircularProgress 
                  percentage={dailyBudgetStatus.percentage} 
                  size={100}
                  strokeWidth={10}
                  color={dailyBudgetStatus.color}
                />
              </View>
              <View style={styles.budgetDetails}>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>📅 Assigned:</Text>
                  <Text style={styles.budgetValue}>₹{storedAssignedDailyAmount.toFixed(2)}</Text>
                </View>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>📉 Spent:</Text>
                  <Text style={[styles.budgetValue, { color: dailyBudgetStatus.color }]}>
                    ₹{dailySpent.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>✅ Balance:</Text>
                  <Text style={[styles.budgetValue, { 
                    color: parseFloat(remainingDaily) < 0 ? '#F44336' : '#4CAF50',
                    fontWeight: 'bold'
                  }]}>
                    ₹{remainingDaily}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </>
      ) : (
        <>
          {storedAssignedMonthlyAmount === null ? (
            <View style={styles.card}>
              <TextInput
                placeholder="Enter Monthly Budget"
                keyboardType="numeric"
                style={styles.input}
                value={assignedMonthlyAmount}
                onChangeText={setAssignedMonthlyAmount}
              />
              <TouchableOpacity style={styles.button} onPress={handleAssignMonthlyAmount}>
                <Ionicons name="wallet" size={20} color="#fff" />
                <Text style={styles.buttonText}>  Assign Monthly Amount</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.summaryCard}>
              <View style={styles.budgetHeader}>
                <View>
                  <Text style={styles.budgetTitle}>Monthly Budget</Text>
                  {monthlyBudgetStatus.message && (
                    <Text style={[styles.budgetAlert, { color: monthlyBudgetStatus.color }]}>
                      {monthlyBudgetStatus.message}
                    </Text>
                  )}
                </View>
                <CircularProgress 
                  percentage={monthlyBudgetStatus.percentage} 
                  size={100}
                  strokeWidth={10}
                  color={monthlyBudgetStatus.color}
                />
              </View>
              <View style={styles.budgetDetails}>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>🗓 Assigned:</Text>
                  <Text style={styles.budgetValue}>₹{storedAssignedMonthlyAmount.toFixed(2)}</Text>
                </View>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>📉 Spent:</Text>
                  <Text style={[styles.budgetValue, { color: monthlyBudgetStatus.color }]}>
                    ₹{monthlySpent.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>✅ Balance:</Text>
                  <Text style={[styles.budgetValue, { 
                    color: parseFloat(remainingMonthly) < 0 ? '#F44336' : '#4CAF50',
                    fontWeight: 'bold'
                  }]}>
                    ₹{remainingMonthly}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </>
      )}

      <View style={styles.card}>
        <Text style={styles.inputLabel}>Category Name (Required) *</Text>
        <TextInput 
          placeholder="e.g., Food, Transport, Shopping" 
          style={styles.input}
          placeholderTextColor="#999"
          value={category} 
          onChangeText={setCategory} 
        />
        
        <Text style={styles.inputLabel}>Amount (Required) *</Text>
        <TextInput 
          placeholder="Enter amount" 
          keyboardType="numeric" 
          style={styles.input}
          placeholderTextColor="#999"
          value={amount} 
          onChangeText={setAmount} 
        />
        
        <Text style={styles.inputLabel}>Note (Optional)</Text>
        <TextInput 
          placeholder="Add notes here..." 
          style={styles.input} 
          value={note} 
          onChangeText={setNote} 
        />
        
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.button} onPress={handleAddExpense}>
            <MaterialIcons name="add-shopping-cart" size={20} color="#fff" />
            <Text style={styles.buttonText}>  Add Expense</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.voiceButton, isRecording && styles.voiceButtonActive]} 
            onPress={handleVoiceInput}
            disabled={isTranscribing}
          >
            {isTranscribing ? (
              <MaterialIcons name="hourglass-empty" size={24} color="#fff" />
            ) : (
              <MaterialIcons 
                name={isRecording ? "mic-off" : "mic"} 
                size={24} 
                color="#fff" 
              />
            )}
          </TouchableOpacity>
        </View>
        
        {isRecording && (
          <Text style={styles.recordingText}>
            🎤 Recording... Speak your expense details
          </Text>
        )}
        
        {isTranscribing && (
          <Text style={styles.recordingText}>
            🔄 Processing voice input...
          </Text>
        )}
      </View>

      {/* Recently Added Expenses */}
      {visibleExpenses.length > 0 && (
        <View style={styles.recentExpensesContainer}>
          <Text style={styles.recentExpensesTitle}>📋 Recent {activeMode === 'daily' ? 'Daily' : 'Monthly'} Expenses</Text>
          {visibleExpenses.slice(-10).reverse().map((item) => {
            const iconData = getCategoryIcon(item.category);
            return (
              <View key={item.id} style={styles.recentExpenseItem}>
                <View style={styles.recentExpenseLeft}>
                  <View style={[styles.recentIconBox, { backgroundColor: `${iconData.color}20` }]}>
                    {renderIcon(iconData)}
                  </View>
                  <View>
                    <Text style={styles.recentCategory}>{item.category}</Text>
                    {item.note ? <Text style={styles.recentNote}>{item.note}</Text> : null}
                  </View>
                </View>
                <Text style={styles.recentAmount}>₹{item.amount.toFixed(2)}</Text>
              </View>
            );
          })}
        </View>
      )}

      <TouchableOpacity 
        style={styles.resetButton} 
        onPress={handleNewTrack}
      >
        <Text style={styles.resetButtonText}>🆕 New Track</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </>
  );

  return (
    <LinearGradient colors={['#000000', '#ffffff']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.headerContainer}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.navigate('HomeScreen')}
          >
            <Ionicons name="arrow-back" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.header}>📊 Expense Tracker</Text>
        </View>
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
        >
          {renderContent()}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Custom Confirmation Dialog */}
      <Modal
        transparent={true}
        visible={confirmDialog.visible}
        animationType="fade"
        onRequestClose={() => confirmDialog.onCancel && confirmDialog.onCancel()}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{confirmDialog.title}</Text>
            <Text style={styles.modalMessage}>{confirmDialog.message}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]} 
                onPress={() => confirmDialog.onCancel && confirmDialog.onCancel()}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.confirmButton]} 
                onPress={() => confirmDialog.onConfirm && confirmDialog.onConfirm()}
              >
                <Text style={styles.confirmButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};


// Place this function inside the ExpenseTracker component:
// const handleNewTrack = async () => { ... } 

// Only one StyleSheet.create at the end:
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  headerContainer: {
    paddingTop: 10,
    marginBottom: 10,
  },
  backButton: {
    marginBottom: 10,
    marginLeft: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: '#fff',
  },
  card: {
    backgroundColor: '#ffffffcc',
    padding: 16,
    borderRadius: 14,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  summaryCard: {
    backgroundColor: '#ffffffcc',
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  budgetTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  budgetAlert: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  budgetDetails: {
    width: '100%',
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  budgetLabel: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
  budgetValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: '#fff',
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
    marginLeft: 2,
    letterSpacing: 0.5,
  },
  inputRequired: {
    borderColor: '#ccc',
    borderWidth: 1,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#000000ff',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    marginRight: 10,
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  voiceButton: {
    backgroundColor: '#FF6B35',
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  voiceButtonActive: {
    backgroundColor: '#E74C3C',
    transform: [{ scale: 0.95 }],
  },
  recordingText: {
    textAlign: 'center',
    color: '#FF6B35',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    fontStyle: 'italic',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#333',
  },
  expenseItem: {
    padding: 16,
    backgroundColor: '#ffffffdd',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  expenseDetails: {
    flex: 1,
  },
  expenseText: {
    fontSize: 16,
    color: '#222',
    fontWeight: '600',
    marginBottom: 2,
  },
  amountText: {
    fontSize: 18,
    color: '#E74C3C',
    fontWeight: 'bold',
  },
  noteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  noteText: {
    color: '#666',
    fontStyle: 'italic',
    fontSize: 14,
    flex: 1,
  },
  resetButton: {
    marginTop: 20,
    alignSelf: 'center',
    backgroundColor: '#ff5e5e',
    padding: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  resetButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  recentExpensesContainer: {
    marginTop: 15,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    padding: 15,
  },
  recentExpensesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  recentExpenseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  recentExpenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  recentIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  recentCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  recentNote: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  recentAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e74c3c',
  },
  deleteButton: {
    backgroundColor: '#ff4444',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginVertical: 4,
    borderRadius: 10,
  },
  deleteText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: '#ffffffcc',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  toggleButton: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: 'transparent',
  },
  toggleButtonActive: {
    backgroundColor: '#00000022',
  },
  toggleText: {
    fontWeight: '600',
    color: '#333',
  },
  toggleTextActive: {
    color: '#000',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 12,
  },
  debugText: {
    fontSize: 12,
    color: '#007AFF',
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    color: '#333',
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  confirmButton: {
    backgroundColor: '#007AFF',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default ExpenseTracker;

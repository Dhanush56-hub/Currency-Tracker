// screens/EnhancedExpenseScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Dimensions,
  Animated,
  Modal,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { auth, db } from './firebaseConfig';
import { collection, addDoc, getDocs, query, where, orderBy, limit } from 'firebase/firestore';

// Conditional Picker import with fallback
let Picker = null;
try {
  const pickerModule = require('@react-native-picker/picker');
  Picker = pickerModule.Picker;
} catch (error) {
  console.log('Picker not available, will use fallback');
}

const { width, height } = Dimensions.get('window');

// Smart category suggestions based on amount and common patterns
const SMART_CATEGORIES = {
  food: {
    keywords: ['restaurant', 'food', 'lunch', 'dinner', 'breakfast', 'coffee', 'pizza', 'burger', 'snack'],
    amountRanges: [5, 50],
    icon: 'restaurant',
    color: '#FF6B35',
    suggestions: ['Restaurant', 'Fast Food', 'Groceries', 'Coffee', 'Takeout']
  },
  transport: {
    keywords: ['uber', 'taxi', 'bus', 'train', 'metro', 'gas', 'fuel', 'parking'],
    amountRanges: [2, 100],
    icon: 'directions-car',
    color: '#4ECDC4',
    suggestions: ['Uber/Taxi', 'Public Transport', 'Gas/Fuel', 'Parking', 'Car Maintenance']
  },
  shopping: {
    keywords: ['store', 'mall', 'shop', 'amazon', 'clothes', 'shoes'],
    amountRanges: [10, 500],
    icon: 'shopping-cart',
    color: '#45B7D1',
    suggestions: ['Clothing', 'Electronics', 'Home Items', 'Personal Care', 'Books']
  },
  entertainment: {
    keywords: ['movie', 'cinema', 'game', 'music', 'netflix', 'spotify'],
    amountRanges: [5, 100],
    icon: 'movie',
    color: '#96CEB4',
    suggestions: ['Movies', 'Streaming', 'Games', 'Concerts', 'Sports Events']
  },
  health: {
    keywords: ['doctor', 'pharmacy', 'medicine', 'hospital', 'gym', 'fitness'],
    amountRanges: [10, 200],
    icon: 'local-hospital',
    color: '#FFEAA7',
    suggestions: ['Doctor Visit', 'Pharmacy', 'Gym', 'Supplements', 'Medical Tests']
  },
  bills: {
    keywords: ['electric', 'water', 'internet', 'phone', 'rent', 'insurance'],
    amountRanges: [20, 1000],
    icon: 'receipt',
    color: '#DDA0DD',
    suggestions: ['Electricity', 'Water', 'Internet', 'Phone', 'Rent', 'Insurance']
  }
};

const QUICK_AMOUNTS = [5, 10, 15, 20, 25, 30, 50, 100];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR'];

export default function EnhancedExpenseScreen({ navigation }) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [suggestedCategories, setSuggestedCategories] = useState([]);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showQuickAmounts, setShowQuickAmounts] = useState(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    loadRecentExpenses();
    animateIn();
  }, []);

  useEffect(() => {
    if (amount || note) {
      generateSmartSuggestions();
    }
  }, [amount, note]);

  const animateIn = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const loadRecentExpenses = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      
      const expensesRef = collection(db, 'expenses');
      const q = query(
        expensesRef,
        where('userEmail', '==', user.email),
        orderBy('date', 'desc'),
        limit(10)
      );
      
      const querySnapshot = await getDocs(q);
      const expenses = [];
      querySnapshot.forEach((doc) => {
        expenses.push({ ...doc.data(), firestoreId: doc.id });
      });
      
      setRecentExpenses(expenses);
    } catch (error) {
      console.error('Error loading recent expenses:', error);
    }
  };

  const generateSmartSuggestions = () => {
    const suggestions = [];
    const amountNum = parseFloat(amount);
    const noteText = note.toLowerCase();
    
    // Check each category for matches
    Object.entries(SMART_CATEGORIES).forEach(([key, categoryData]) => {
      let score = 0;
      
      // Check keyword matches
      categoryData.keywords.forEach(keyword => {
        if (noteText.includes(keyword)) {
          score += 3;
        }
      });
      
      // Check amount range
      if (amountNum >= categoryData.amountRanges[0] && amountNum <= categoryData.amountRanges[1]) {
        score += 1;
      }
      
      // Check recent expense patterns
      const recentSimilar = recentExpenses.filter(exp => 
        exp.category.toLowerCase().includes(key) || 
        categoryData.keywords.some(k => exp.note?.toLowerCase().includes(k))
      );
      if (recentSimilar.length > 0) {
        score += 2;
      }
      
      if (score > 0) {
        suggestions.push({
          category: key,
          score,
          data: categoryData,
          suggestions: categoryData.suggestions
        });
      }
    });
    
    // Sort by score and take top 3
    suggestions.sort((a, b) => b.score - a.score);
    setSuggestedCategories(suggestions.slice(0, 3));
  };

  const selectQuickAmount = (quickAmount) => {
    setAmount(quickAmount.toString());
    setShowQuickAmounts(false);
  };

  const selectCategory = (categoryName) => {
    setCategory(categoryName);
    setShowCategoryPicker(false);
  };

  const addExpense = async () => {
    if (!amount || !category) {
      Alert.alert('Error', 'Please enter both amount and category');
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert('Error', 'Please login to add expenses');
        return;
      }

      const newExpense = {
        id: Date.now(),
        amount: parseFloat(amount),
        currency,
        category,
        note: note || '',
        timestamp: new Date().toISOString(),
        date: Date.now(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        period: 'daily', // Default to daily
        userEmail: user.email,
        userId: user.uid,
        createdAt: new Date().toISOString()
      };

      // Save to Firestore
      await addDoc(collection(db, 'expenses'), newExpense);

      // Success animation
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      Alert.alert('Success', 'Expense added successfully!', [
        { 
          text: 'Add Another', 
          onPress: resetForm 
        },
        { 
          text: 'View Expenses', 
          onPress: () => navigation.navigate('ExpenseTracker') 
        }
      ]);

      resetForm();

    } catch (error) {
      console.error('Error adding expense:', error);
      Alert.alert('Error', 'Failed to add expense. Please try again.');
    }
  };

  const resetForm = () => {
    setAmount('');
    setCategory('');
    setNote('');
    setSuggestedCategories([]);
    loadRecentExpenses(); // Refresh recent expenses
  };

  const renderSmartSuggestion = (suggestion, index) => (
    <TouchableOpacity
      key={index}
      style={[styles.suggestionCard, { borderColor: suggestion.data.color }]}
      onPress={() => selectCategory(suggestion.suggestions[0])}
    >
      <MaterialIcons 
        name={suggestion.data.icon} 
        size={24} 
        color={suggestion.data.color} 
      />
      <View style={styles.suggestionText}>
        <Text style={styles.suggestionTitle}>{suggestion.suggestions[0]}</Text>
        <Text style={styles.suggestionScore}>Match: {suggestion.score}/5</Text>
      </View>
    </TouchableOpacity>
  );

  const renderQuickAmount = (quickAmount, index) => (
    <TouchableOpacity
      key={index}
      style={styles.quickAmountButton}
      onPress={() => selectQuickAmount(quickAmount)}
    >
      <Text style={styles.quickAmountText}>${quickAmount}</Text>
    </TouchableOpacity>
  );

  const renderRecentExpense = (expense, index) => {
    const categoryData = Object.values(SMART_CATEGORIES).find(cat => 
      cat.suggestions.some(s => s.toLowerCase().includes(expense.category.toLowerCase()))
    );

    return (
      <TouchableOpacity
        key={index}
        style={styles.recentExpenseCard}
        onPress={() => {
          setAmount(expense.amount.toString());
          setCategory(expense.category);
          setNote(expense.note);
        }}
      >
        <MaterialIcons 
          name={categoryData?.icon || 'receipt'} 
          size={20} 
          color={categoryData?.color || '#666'} 
        />
        <View style={styles.recentExpenseInfo}>
          <Text style={styles.recentExpenseCategory}>{expense.category}</Text>
          <Text style={styles.recentExpenseAmount}>${expense.amount}</Text>
        </View>
        <Text style={styles.recentExpenseDate}>{expense.date}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <LinearGradient 
      colors={isDarkMode ? ['#000000', '#1a1a2e', '#16213e'] : ['#f8f9fa', '#e9ecef', '#dee2e6']} 
      style={styles.container}
    >
      <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <Text style={[styles.title, { color: isDarkMode ? '#fff' : '#333' }]}>
          💰 Add New Expense
        </Text>

        {/* Currency and Theme Toggle */}
        <View style={styles.topControls}>
          <View style={styles.currencyContainer}>
            <Text style={[styles.currencyLabel, { color: isDarkMode ? '#fff' : '#333' }]}>Currency:</Text>
            {Picker ? (
              <Picker
                selectedValue={currency}
                style={[styles.currencyPicker, { color: isDarkMode ? '#fff' : '#333' }]}
                onValueChange={setCurrency}
                dropdownIconColor={isDarkMode ? '#fff' : '#333'}
              >
                {CURRENCIES.map(curr => (
                  <Picker.Item key={curr} label={curr} value={curr} />
                ))}
              </Picker>
            ) : (
              <TouchableOpacity 
                style={[styles.currencyFallback, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }]}
                onPress={() => {
                  const nextIndex = (CURRENCIES.indexOf(currency) + 1) % CURRENCIES.length;
                  setCurrency(CURRENCIES[nextIndex]);
                }}
              >
                <Text style={[styles.currencyFallbackText, { color: isDarkMode ? '#fff' : '#333' }]}>
                  {currency} ▼
                </Text>
              </TouchableOpacity>
            )}
          </View>
          
          <TouchableOpacity
            style={styles.themeToggle}
            onPress={() => setIsDarkMode(!isDarkMode)}
          >
            <Ionicons 
              name={isDarkMode ? 'sunny' : 'moon'} 
              size={24} 
              color={isDarkMode ? '#FFF' : '#333'} 
            />
          </TouchableOpacity>
        </View>

        {/* Amount Input */}
        <View style={styles.inputSection}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#fff' : '#333' }]}>Amount</Text>
          <View style={styles.amountInputContainer}>
            <TextInput
              style={[styles.amountInput, { 
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                color: isDarkMode ? '#fff' : '#333'
              }]}
              placeholder={`Enter amount in ${currency}`}
              placeholderTextColor={isDarkMode ? '#999' : '#666'}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={styles.quickAmountToggle}
              onPress={() => setShowQuickAmounts(!showQuickAmounts)}
            >
              <MaterialIcons name="speed" size={24} color="#FF6B35" />
            </TouchableOpacity>
          </View>

          {showQuickAmounts && (
            <View style={styles.quickAmountsContainer}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {QUICK_AMOUNTS.map(renderQuickAmount)}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Category Input */}
        <View style={styles.inputSection}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#fff' : '#333' }]}>Category</Text>
          <TouchableOpacity
            style={[styles.categoryInput, {
              backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
            }]}
            onPress={() => setShowCategoryPicker(true)}
          >
            <Text style={[styles.categoryInputText, { 
              color: category ? (isDarkMode ? '#fff' : '#333') : (isDarkMode ? '#999' : '#666')
            }]}>
              {category || 'Select or type category'}
            </Text>
            <MaterialIcons name="arrow-drop-down" size={24} color={isDarkMode ? '#fff' : '#333'} />
          </TouchableOpacity>

          {/* Smart Suggestions */}
          {suggestedCategories.length > 0 && (
            <View style={styles.suggestionsContainer}>
              <Text style={[styles.suggestionsTitle, { color: isDarkMode ? '#fff' : '#333' }]}>
                Smart Suggestions
              </Text>
              {suggestedCategories.map(renderSmartSuggestion)}
            </View>
          )}
        </View>

        {/* Note Input */}
        <View style={styles.inputSection}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#fff' : '#333' }]}>Note (Optional)</Text>
          <TextInput
            style={[styles.noteInput, {
              backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
              color: isDarkMode ? '#fff' : '#333'
            }]}
            placeholder="Add a note about this expense..."
            placeholderTextColor={isDarkMode ? '#999' : '#666'}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Recent Expenses */}
        {recentExpenses.length > 0 && (
          <View style={styles.recentSection}>
            <Text style={[styles.sectionTitle, { color: isDarkMode ? '#fff' : '#333' }]}>
              Quick Fill from Recent
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {recentExpenses.slice(0, 5).map(renderRecentExpense)}
            </ScrollView>
          </View>
        )}

        {/* Add Button */}
        <TouchableOpacity style={styles.addButton} onPress={addExpense}>
          <LinearGradient
            colors={['#FF6B35', '#F7931E']}
            style={styles.addButtonGradient}
          >
            <MaterialIcons name="add" size={24} color="#fff" />
            <Text style={styles.addButtonText}>Add Expense</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      {/* Category Picker Modal */}
      <Modal
        visible={showCategoryPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, {
            backgroundColor: isDarkMode ? '#1a1a2e' : '#fff'
          }]}>
            <Text style={[styles.modalTitle, { color: isDarkMode ? '#fff' : '#333' }]}>
              Select Category
            </Text>
            
            <ScrollView style={styles.categoryList}>
              {Object.entries(SMART_CATEGORIES).map(([key, categoryData]) => 
                categoryData.suggestions.map((suggestion, index) => (
                  <TouchableOpacity
                    key={`${key}-${index}`}
                    style={styles.categoryOption}
                    onPress={() => selectCategory(suggestion)}
                  >
                    <MaterialIcons 
                      name={categoryData.icon} 
                      size={24} 
                      color={categoryData.color} 
                    />
                    <Text style={[styles.categoryOptionText, { color: isDarkMode ? '#fff' : '#333' }]}>
                      {suggestion}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowCategoryPicker(false)}
            >
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  currencyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  currencyLabel: {
    fontSize: 16,
    marginRight: 10,
  },
  currencyPicker: {
    flex: 1,
    height: 40,
  },
  currencyFallback: {
    flex: 1,
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  currencyFallbackText: {
    fontSize: 16,
  },
  themeToggle: {
    padding: 10,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  inputSection: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountInput: {
    flex: 1,
    borderRadius: 12,
    padding: 15,
    fontSize: 18,
    fontWeight: 'bold',
  },
  quickAmountToggle: {
    marginLeft: 10,
    padding: 12,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
  },
  quickAmountsContainer: {
    marginTop: 10,
  },
  quickAmountButton: {
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#FF6B35',
  },
  quickAmountText: {
    color: '#FF6B35',
    fontWeight: 'bold',
    fontSize: 14,
  },
  categoryInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 15,
  },
  categoryInputText: {
    fontSize: 16,
  },
  suggestionsContainer: {
    marginTop: 15,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
  },
  suggestionText: {
    marginLeft: 12,
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  suggestionScore: {
    fontSize: 12,
    color: '#ccc',
  },
  noteInput: {
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    textAlignVertical: 'top',
    minHeight: 80,
  },
  recentSection: {
    marginBottom: 25,
  },
  recentExpenseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 12,
    borderRadius: 10,
    marginRight: 10,
    minWidth: 150,
  },
  recentExpenseInfo: {
    marginLeft: 8,
    flex: 1,
  },
  recentExpenseCategory: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  recentExpenseAmount: {
    fontSize: 12,
    color: '#ccc',
  },
  recentExpenseDate: {
    fontSize: 10,
    color: '#aaa',
  },
  addButton: {
    marginTop: 20,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    padding: 18,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.9,
    maxHeight: height * 0.7,
    borderRadius: 15,
    padding: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  categoryList: {
    maxHeight: height * 0.5,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  categoryOptionText: {
    fontSize: 16,
    marginLeft: 12,
  },
  modalCloseButton: {
    backgroundColor: '#FF6B35',
    padding: 15,
    borderRadius: 10,
    marginTop: 15,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
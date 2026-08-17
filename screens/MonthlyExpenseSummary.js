
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Dimensions, TouchableOpacity, Alert, ScrollView, Animated, Platform, Modal, Share } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
// Removed Picker, using horizontal scrollable month bar
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { PieChart, LineChart } from 'react-native-chart-kit';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { auth, db } from './firebaseConfig';
import { collection, getDocs, deleteDoc, doc, query, where, onSnapshot } from 'firebase/firestore';

const screenWidth = Dimensions.get('window').width;

const formatDateTime = (timestamp) => {
  const d = new Date(timestamp);
  return d.toLocaleString();
};

const MonthlyExpenseSummary = () => {
  const navigation = useNavigation();
  const [expenses, setExpenses] = useState([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [topCategory, setTopCategory] = useState('');
  const [categoryData, setCategoryData] = useState([]);
  const [allExpenses, setAllExpenses] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const currentYear = new Date().getFullYear();
  const [confirmDialog, setConfirmDialog] = useState({ visible: false, title: '', message: '', onConfirm: null, onCancel: null });
  const [statistics, setStatistics] = useState({
    avgMonthlySpending: 0,
    highestMonth: '',
    lowestMonth: '',
    trend: 'stable',
    last3MonthsData: []
  });

  // Get all unique years from expenses
  const getYears = (expensesArr) => {
    const years = expensesArr.map(e => new Date(e.id).getFullYear());
    return Array.from(new Set(years)).sort((a, b) => b - a);
  };

  const fetchExpenses = async () => {
    const user = auth.currentUser;
    if (!user) {
      console.log('No user logged in');
      setAllExpenses([]);
      return null;
    }
    
    const userEmail = user.email;
    
    // Load expenses from Firestore with real-time listener
    const expensesRef = collection(db, 'expenses');
    const q = query(expensesRef, where('userEmail', '==', userEmail));
    
    console.log('Setting up Firestore listener for Monthly Summary, user:', userEmail);
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const expensesArr = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        console.log('Monthly Summary - Firestore doc:', docSnap.id, data);
        expensesArr.push({ ...data, firestoreId: docSnap.id });
      });
      console.log('✅ Monthly Summary - Loaded expenses from Firestore:', expensesArr.length);
      setAllExpenses(expensesArr);
    }, (error) => {
      console.error('❌ Monthly Summary - Firestore error:', error);
      Alert.alert('Error', 'Failed to load expenses: ' + error.message);
    });
    
    return unsubscribe;
  };

  useEffect(() => {
    let unsubscribeFirestore = null;
    
    fetchExpenses().then(unsub => {
      unsubscribeFirestore = unsub;
    });
    
    // Add listener to refresh expenses when screen is focused
    const unsubscribeNavigation = navigation.addListener('focus', () => {
      fetchExpenses().then(unsub => {
        if (unsubscribeFirestore) unsubscribeFirestore();
        unsubscribeFirestore = unsub;
      });
    });
    
    return () => {
      if (unsubscribeFirestore) unsubscribeFirestore();
      unsubscribeNavigation();
    };
  }, [navigation]);

  useEffect(() => {
    // Filter for selected month in current year
    const filtered = allExpenses.filter(e => {
      const d = new Date(e.id);
      return d.getMonth() === selectedMonth && d.getFullYear() === currentYear;
    });
    setExpenses(filtered);
    // Total spent
    const total = filtered.reduce((sum, e) => sum + (e.amount || 0), 0);
    setTotalSpent(total);
    // Category-wise
    const catMap = {};
    filtered.forEach(e => {
      if (!catMap[e.category]) catMap[e.category] = 0;
      catMap[e.category] += e.amount;
    });
    // Pie chart data
    const pieData = Object.keys(catMap).map((cat, i) => ({
      name: cat,
      amount: catMap[cat],
      color: `hsl(${i * 60}, 70%, 60%)`,
      legendFontColor: '#222',
      legendFontSize: 14,
    }));
    setCategoryData(pieData);
    // Top category
    let top = '';
    let max = 0;
    Object.entries(catMap).forEach(([cat, amt]) => {
      if (amt > max) {
        max = amt;
        top = cat;
      }
    });
    setTopCategory(top);
  }, [allExpenses, selectedMonth]);

  // Calculate statistics
  useEffect(() => {
    if (allExpenses.length === 0) return;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Calculate spending for each month
    const monthlyTotals = {};
    allExpenses.forEach(expense => {
      const expenseDate = new Date(expense.id);
      if (expenseDate.getFullYear() === currentYear) {
        const month = expenseDate.getMonth();
        if (!monthlyTotals[month]) monthlyTotals[month] = 0;
        monthlyTotals[month] += expense.amount;
      }
    });

    // Calculate average
    const monthsWithData = Object.keys(monthlyTotals).length;
    const totalSpending = Object.values(monthlyTotals).reduce((sum, amt) => sum + amt, 0);
    const avgMonthlySpending = monthsWithData > 0 ? totalSpending / monthsWithData : 0;

    // Find highest and lowest
    let highestMonth = '';
    let lowestMonth = '';
    let highestAmount = -Infinity;
    let lowestAmount = Infinity;

    Object.entries(monthlyTotals).forEach(([month, amount]) => {
      if (amount > highestAmount) {
        highestAmount = amount;
        highestMonth = monthNames[parseInt(month)];
      }
      if (amount < lowestAmount) {
        lowestAmount = amount;
        lowestMonth = monthNames[parseInt(month)];
      }
    });

    // Calculate trend (last 3 months)
    const currentMonth = new Date().getMonth();
    const last3Months = [];
    for (let i = 2; i >= 0; i--) {
      const monthIdx = (currentMonth - i + 12) % 12;
      last3Months.push({
        month: monthNames[monthIdx],
        amount: monthlyTotals[monthIdx] || 0
      });
    }

    // Determine trend
    let trend = 'stable';
    if (last3Months.length >= 2) {
      const recent = last3Months[last3Months.length - 1].amount;
      const previous = last3Months[last3Months.length - 2].amount;
      if (recent > previous * 1.1) trend = 'increasing';
      else if (recent < previous * 0.9) trend = 'decreasing';
    }

    setStatistics({
      avgMonthlySpending,
      highestMonth,
      lowestMonth,
      trend,
      last3MonthsData: last3Months
    });
  }, [allExpenses, currentYear]);

  // Export to CSV
  const exportToCSV = async () => {
    if (expenses.length === 0) {
      Alert.alert('No Data', 'There are no expenses to export for this month.');
      return;
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = monthNames[selectedMonth];

    // Create CSV content
    let csvContent = 'Category,Amount,Note,Date\n';
    expenses.forEach(expense => {
      const date = new Date(expense.id).toLocaleDateString();
      const category = expense.category.replace(/,/g, ' ');
      const note = (expense.note || '').replace(/,/g, ' ');
      csvContent += `${category},${expense.amount},${note},${date}\n`;
    });

    // Add summary
    csvContent += `\nTotal Spent,${totalSpent.toFixed(2)}\n`;
    csvContent += `Top Category,${topCategory}\n`;

    try {
      if (Platform.OS === 'web') {
        // For web: download as file
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Expenses_${monthName}_${currentYear}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        Alert.alert('Success', 'CSV file downloaded!');
      } else {
        // For mobile: share the CSV content
        await Share.share({
          message: csvContent,
          title: `Expenses for ${monthName} ${currentYear}`,
        });
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Error', 'Failed to export data');
    }
  };

  const handleDeleteExpense = async (idOrItem, firestoreId) => {
    try {
      // Handle both function signatures: (item) or (id, firestoreId)
      let id, actualFirestoreId, item;
      
      if (typeof idOrItem === 'object') {
        // Called with item object (from web delete button)
        item = idOrItem;
        id = item.id;
        actualFirestoreId = item.firestoreId;
      } else {
        // Called with separate parameters (from swipe action)
        id = idOrItem;
        actualFirestoreId = firestoreId;
        item = allExpenses.find(e => e.id === id);
      }
      
      console.log('🗑️ Monthly Summary - Delete clicked, ID:', id, 'Firestore ID:', actualFirestoreId);
      
      if (!actualFirestoreId) {
        const msg = 'Cannot delete: Missing Firestore ID';
        if (Platform.OS === 'web') {
          window.alert(msg);
        } else {
          Alert.alert('Error', msg);
        }
        return;
      }
      
      if (!item) {
        const msg = 'Expense not found';
        if (Platform.OS === 'web') {
          window.alert(msg);
        } else {
          Alert.alert('Error', msg);
        }
        return;
      }
      
      // Confirm deletion
      const confirmed = Platform.OS === 'web'
        ? await new Promise((resolve) => {
            setConfirmDialog({
              visible: true,
              title: 'Delete Expense',
              message: `Delete ${item.category} ₹${item.amount.toFixed(2)}?`,
              onConfirm: () => { setConfirmDialog({ visible: false, title: '', message: '', onConfirm: null }); resolve(true); },
              onCancel: () => { setConfirmDialog({ visible: false, title: '', message: '', onConfirm: null }); resolve(false); }
            });
          })
        : await new Promise((resolve) => {
            Alert.alert(
              'Delete Expense',
              `Remove: ${item.category} ₹${item.amount.toFixed(2)}?`,
              [
                { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
                { text: 'Delete', style: 'destructive', onPress: () => resolve(true) }
              ]
            );
          });
      
      if (!confirmed) {
        console.log('Delete cancelled');
        return;
      }
      
      console.log('Deleting expense:', item.category, item.amount);
      
      // Delete from Firestore (real-time listener will auto-update the UI)
      console.log('🗑️ Monthly Summary - Deleting from Firestore, ID:', actualFirestoreId);
      await deleteDoc(doc(db, 'expenses', actualFirestoreId));
      console.log('✅ Monthly Summary - Expense deleted from Firestore successfully');
      
      const successMsg = `Removed: ${item.category} ₹${item.amount.toFixed(2)}`;
      if (Platform.OS === 'web') {
        window.alert(successMsg);
      } else {
        Alert.alert('Deleted', successMsg);
      }
      
    } catch (error) {
      console.error('❌ Error deleting expense:', error);
      const errorMsg = 'Failed to delete expense: ' + error.message;
      if (Platform.OS === 'web') {
        window.alert(errorMsg);
      } else {
        Alert.alert('Error', errorMsg);
      }
    }
  };

  const renderHeader = () => {
    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];
    return (
      <>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.navigate('HomeScreen')}
        >
          <Ionicons name="arrow-back" size={28} color="#fff" />
        </TouchableOpacity>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop: 16, marginBottom: 8}} contentContainerStyle={{paddingHorizontal: 10}}>
          {monthNames.map((name, idx) => (
            <TouchableOpacity
              key={name}
              onPress={() => setSelectedMonth(idx)}
              style={{
                backgroundColor: selectedMonth === idx ? '#1E90FF' : '#fff',
                borderRadius: 20,
                paddingVertical: 8,
                paddingHorizontal: 18,
                marginRight: 10,
                borderWidth: selectedMonth === idx ? 0 : 1,
                borderColor: '#ccc',
                elevation: selectedMonth === idx ? 3 : 0,
              }}
            >
              <Text style={{color: selectedMonth === idx ? '#fff' : '#222', fontWeight: 'bold', fontSize: 16}}>{name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <Text style={styles.header}>{monthNames[selectedMonth]} {currentYear} Spending</Text>
        
        {/* Export Button */}
        <TouchableOpacity style={styles.exportButton} onPress={exportToCSV}>
          <MaterialIcons name="file-download" size={20} color="#fff" />
          <Text style={styles.exportButtonText}>  Export CSV</Text>
        </TouchableOpacity>

        {/* Statistics Card */}
        {statistics.last3MonthsData.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>📈 Spending Trends</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Average</Text>
                <Text style={styles.statValue}>₹{statistics.avgMonthlySpending.toFixed(2)}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Trend</Text>
                <Text style={[styles.statValue, {
                  color: statistics.trend === 'increasing' ? '#F44336' : 
                         statistics.trend === 'decreasing' ? '#4CAF50' : '#2196F3'
                }]}>
                  {statistics.trend === 'increasing' ? '📈' : 
                   statistics.trend === 'decreasing' ? '📉' : '➡️'} {statistics.trend}
                </Text>
              </View>
            </View>
            {statistics.highestMonth && (
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Highest Month</Text>
                  <Text style={styles.statValue}>{statistics.highestMonth}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Lowest Month</Text>
                  <Text style={styles.statValue}>{statistics.lowestMonth}</Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Last 3 Months Trend Chart */}
        {statistics.last3MonthsData.length > 1 && (
          <View style={styles.chartCard}>
            <Text style={styles.sectionTitle}>Last 3 Months Comparison</Text>
            <LineChart
              data={{
                labels: statistics.last3MonthsData.map(d => d.month),
                datasets: [{
                  data: statistics.last3MonthsData.map(d => d.amount || 0)
                }]
              }}
              width={screenWidth - 48}
              height={180}
              chartConfig={{
                backgroundColor: '#fff',
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
                labelColor: () => '#333',
                style: {
                  borderRadius: 16
                },
                propsForDots: {
                  r: '6',
                  strokeWidth: '2',
                  stroke: '#2196F3'
                }
              }}
              bezier
              style={{
                marginVertical: 8,
                borderRadius: 16
              }}
            />
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.bigText}>₹{totalSpent.toFixed(2)}</Text>
          <Text style={styles.label}>Total Spent</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Top Category</Text>
          <Text style={styles.bigText}>{topCategory || 'N/A'}</Text>
        </View>
        {categoryData.length > 0 && (
          <View style={styles.chartCard}>
            <PieChart
              data={categoryData.map(d => ({
                name: d.name,
                population: d.amount,
                color: d.color,
                legendFontColor: d.legendFontColor,
                legendFontSize: d.legendFontSize,
              }))}
              width={screenWidth - 32}
              height={220}
              chartConfig={{
                backgroundColor: '#fff',
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                color: (opacity = 1) => `rgba(0,0,0,${opacity})`,
                labelColor: () => '#222',
              }}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        )}
        <View style={styles.card}>
          <Text style={styles.label}>Day-by-Day Expenses</Text>
          {expenses.length === 0 && (
            <Text style={{ color: '#888', marginTop: 10 }}>No expenses this month.</Text>
          )}
        </View>
      </>
    );
  };

  const renderRightActions = (progress, dragX, item) => {
    const scale = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [1, 0],
      extrapolate: 'clamp',
    });
    return (
      <TouchableOpacity
        onPress={() => {
          Alert.alert('Delete', 'Delete this expense?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => handleDeleteExpense(item.id, item.firestoreId) }
          ]);
        }}
        style={{backgroundColor:'#ff4444', justifyContent:'center', alignItems:'flex-end', paddingHorizontal:20, marginVertical:4, borderRadius:10}}
      >
        <Animated.Text style={{color:'#fff', fontWeight:'bold', fontSize:16, transform:[{scale}]}}>🗑 Delete</Animated.Text>
      </TouchableOpacity>
    );
  };

  const renderItem = ({ item }) => (
    <Swipeable renderRightActions={(progress, dragX) => renderRightActions(progress, dragX, item)}>
      <View style={styles.expenseItem}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.expenseText}>{item.category} | ₹{item.amount.toFixed(2)}</Text>
            <Text style={styles.noteText}>{item.note}</Text>
            <Text style={styles.dateText}>{formatDateTime(item.id)}</Text>
          </View>
          {Platform.OS === 'web' && (
            <TouchableOpacity 
              onPress={() => handleDeleteExpense(item)} 
              style={{ padding: 10, backgroundColor: '#ff4444', borderRadius: 8 }}>
              <Text style={{ color: '#fff', fontSize: 18 }}>🗑️</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Swipeable>
  );

  return (
    <LinearGradient colors={['#000000', '#ffffff']} style={styles.container}>
      <FlatList
        data={expenses}
        keyExtractor={item => item.id.toString()}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{ paddingBottom: 40 }}
      />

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

const styles = StyleSheet.create({
  backButton: {
    marginTop: 40,
    marginLeft: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: { flex: 1, padding: 0 },
  header: { fontSize: 28, fontWeight: 'bold', color: '#fff', textAlign: 'center', marginVertical: 24 },
  card: { backgroundColor: '#ffffffcc', borderRadius: 16, marginHorizontal: 16, marginBottom: 18, padding: 18, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  chartCard: { backgroundColor: '#fff', borderRadius: 16, marginHorizontal: 16, marginBottom: 18, padding: 8, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  bigText: { fontSize: 32, fontWeight: 'bold', color: '#222', marginBottom: 6 },
  label: { fontSize: 18, color: '#333', fontWeight: '600', marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  exportButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  exportButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    marginHorizontal: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  expenseItem: { backgroundColor: '#f7f7f7', borderRadius: 10, padding: 12, marginBottom: 10, width: '100%' },
  expenseText: { fontSize: 16, fontWeight: '600', color: '#222' },
  noteText: { color: '#666', fontSize: 14, fontStyle: 'italic', marginTop: 2 },
  dateText: { color: '#888', fontSize: 13, marginTop: 2 },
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

export default MonthlyExpenseSummary;

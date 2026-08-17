// screens/DebugScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Button, Alert, Platform } from 'react-native';
import { auth, db } from './firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';

export default function DebugScreen() {
  const [debugInfo, setDebugInfo] = useState({});
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      // Collect debug information
      const info = {
        firebaseConnected: !!auth,
        isSignedIn: !!currentUser,
        hasUser: !!currentUser,
        userEmail: currentUser?.email || 'N/A',
        userId: currentUser?.uid || 'N/A',
        emailVerified: currentUser?.emailVerified || false,
        environment: Platform.OS,
        userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'N/A',
        timestamp: new Date().toISOString(),
      };

      // Try to get expense count from Firestore
      if (currentUser) {
        try {
          const expensesRef = collection(db, 'expenses');
          const q = query(expensesRef, where('userEmail', '==', currentUser.email));
          const snapshot = await getDocs(q);
          info.expenseCount = snapshot.size;
        } catch (error) {
          console.error('Error getting expense count:', error);
          info.expenseCount = 'Error';
        }
      }

      setDebugInfo(info);
    });

    return () => unsubscribe();
  }, []);

  const testFirebaseConnection = async () => {
    try {
      const currentUser = auth.currentUser;
      Alert.alert('Success', `Firebase is properly initialized. User: ${currentUser ? 'Logged in' : 'Not logged in'}`);
    } catch (error) {
      Alert.alert('Error', `Firebase connection failed: ${error.message}`);
      console.error('Firebase test failed:', error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>🔧 Debug Information</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Firebase Status</Text>
        <Text style={styles.item}>Firebase Connected: {debugInfo.firebaseConnected ? '✅' : '❌'}</Text>
        <Text style={styles.item}>Signed In: {debugInfo.isSignedIn ? '✅' : '❌'}</Text>
        <Text style={styles.item}>Email Verified: {debugInfo.emailVerified ? '✅' : '❌'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>System</Text>
        <Text style={styles.item}>Platform: {debugInfo.environment}</Text>
        <Text style={styles.item}>User Agent: {debugInfo.userAgent}</Text>
        <Text style={styles.item}>Timestamp: {debugInfo.timestamp}</Text>
      </View>

      <View style={styles.section}>
        <Button 
          title="Test Firebase Connection" 
          onPress={testFirebaseConnection}
        />
      </View>

      {user && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>User Information</Text>
          <Text style={styles.item}>ID: {debugInfo.userId}</Text>
          <Text style={styles.item}>Email: {debugInfo.userEmail}</Text>
          <Text style={styles.item}>Expenses: {debugInfo.expenseCount || 0}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  section: {
    backgroundColor: 'white',
    padding: 15,
    marginBottom: 15,
    borderRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#555',
  },
  item: {
    fontSize: 14,
    marginBottom: 5,
    color: '#666',
  },
});
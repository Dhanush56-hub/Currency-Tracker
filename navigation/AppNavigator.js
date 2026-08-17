import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { View, Text, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { auth } from '../screens/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { ThemeProvider } from '../context/ThemeContext';

import DrawerNavigator from './DrawerNavigator';
import AuthStackNavigator from './AuthStackNavigator';

const LoadingScreen = () => (
  <LinearGradient
    colors={['#22b0ccff', '#ffffffff']}
    style={styles.loadingContainer}
  >
    <Text style={styles.loadingTitle}>💼 Currency Tracker</Text>
    <ActivityIndicator size="large" color="#000000ff" style={styles.spinner} />
    <Text style={styles.loadingText}>Loading...</Text>
  </LinearGradient>
);

const AppNavigator = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <ThemeProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <NavigationContainer>
          {user ? <DrawerNavigator /> : <AuthStackNavigator />}
        </NavigationContainer>
      </GestureHandlerRootView>
    </ThemeProvider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 30,
  },
  spinner: {
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f44336',
    marginBottom: 10,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});

export default AppNavigator;

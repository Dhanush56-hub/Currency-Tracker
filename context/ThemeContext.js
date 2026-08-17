import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    loadThemePreference();
  }, []);

  const loadThemePreference = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('themePreference');
      if (savedTheme !== null) {
        setIsDarkMode(savedTheme === 'dark');
      }
    } catch (error) {
      console.log('Error loading theme preference:', error);
    }
  };

  const toggleTheme = async () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    try {
      await AsyncStorage.setItem('themePreference', newTheme ? 'dark' : 'light');
    } catch (error) {
      console.log('Error saving theme preference:', error);
    }
  };

  const theme = {
    isDark: isDarkMode,
    colors: {
      // Background colors
      background: isDarkMode ? '#121212' : '#ffffff',
      backgroundSecondary: isDarkMode ? '#1E1E1E' : '#f5f5f5',
      card: isDarkMode ? '#2C2C2C' : '#ffffff',
      
      // Text colors
      text: isDarkMode ? '#FFFFFF' : '#000000',
      textSecondary: isDarkMode ? '#B0B0B0' : '#666666',
      textTertiary: isDarkMode ? '#808080' : '#999999',
      
      // Primary colors
      primary: isDarkMode ? '#4CAF50' : '#4CAF50',
      primaryDark: isDarkMode ? '#388E3C' : '#2E7D32',
      
      // Accent colors
      accent: isDarkMode ? '#2196F3' : '#1976D2',
      success: '#4CAF50',
      warning: '#FFC107',
      danger: '#F44336',
      info: '#2196F3',
      
      // Border colors
      border: isDarkMode ? '#404040' : '#E0E0E0',
      borderLight: isDarkMode ? '#303030' : '#F0F0F0',
      
      // Gradient colors
      gradientStart: isDarkMode ? '#1a1a1a' : '#667eea',
      gradientEnd: isDarkMode ? '#2d2d2d' : '#764ba2',
      
      // Special colors
      shadow: isDarkMode ? '#000000' : '#cccccc',
      overlay: isDarkMode ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.5)',
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

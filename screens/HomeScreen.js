import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useColorScheme,
  Animated,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const HomeScreen = () => {
  const colorScheme = useColorScheme();
  const navigation = useNavigation();
  const isDark = colorScheme === 'dark';

  const handlePressIn = (scaleAnim) => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = (scaleAnim, screen) => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start(() => navigation.navigate(screen));
  };

  const renderCard = (icon, label, screen, IconComponent, iconName, iconColor) => {
    const scaleAnim = new Animated.Value(1);
    return (
      <Pressable
        onPressIn={() => handlePressIn(scaleAnim)}
        onPressOut={() => handlePressOut(scaleAnim, screen)}
      >
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ scale: scaleAnim }],
              backgroundColor: isDark ? '#222' : '#ffffffcc',
            },
          ]}
        >
          <IconComponent name={iconName} size={40} color={iconColor} />
          <Text style={[styles.cardText, { color: isDark ? '#fff' : '#000' }]}>{label}</Text>
        </Animated.View>
      </Pressable>
    );
  };

  return (
    <LinearGradient
      colors={isDark ? ['#000000', '#ffffff'] : ['#000000', '#ffffff']}
      style={styles.container}
    >
      {/* Top Gradient Header */}
      <LinearGradient
        colors={isDark ? ['#000000ff', '#000000ff'] : ['#00000022', '#000000ff']}
        style={styles.navbar}
      >
        <Text style={[styles.navTitle, { color: isDark ? '#989898ff' : '#b7b7b7ff' }]}>
          💼 Currency Tracker
        </Text>
      </LinearGradient>

      {/* Buttons */}
      <View style={styles.cardContainer}>
        {renderCard('💱', 'Currency Converter', 'CurrencyConverter', Ionicons, 'cash-outline', '#4CAF50')}
        {renderCard('💸', 'Expense Tracker', 'ExpenseTracker', FontAwesome5, 'wallet', '#F44336')}
        {renderCard('📊', "Monthly Summary", 'MonthlyExpenseSummary', Ionicons, 'stats-chart', '#3F51B5')}
      </View>

      {/* Bottom Footer */}
      <LinearGradient
        colors={isDark ? ['#111', '#000'] : ['#f4f4f4ff', '#ffffff']}
        style={styles.footer}
      >
        <Text style={[styles.footerText, { color: isDark ? '#aaa' : '#fff' }]}>
          
        </Text>
      </LinearGradient>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  navbar: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  cardContainer: {
    paddingHorizontal: 20,
    gap: 24,
  },
  card: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    marginBottom: 10,
    shadowColor: '#000',
  },
  cardText: {
    fontSize: 18,
    marginTop: 10,
    fontWeight: '600',
  },
  footer: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    opacity: 0.8,
  },
});

export default HomeScreen;

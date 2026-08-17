import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '../screens/HomeScreen';
import CurrencyConverter from '../screens/CurrencyConverter';

import ExpenseTracker from '../screens/ExpenseTracker';
import MonthlyExpenseSummary from '../screens/MonthlyExpenseSummary';

const Stack = createNativeStackNavigator();

const MainStackNavigator = () => {
  return (
    <Stack.Navigator initialRouteName="HomeScreen">
      <Stack.Screen
        name="HomeScreen"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="CurrencyConverter"
        component={CurrencyConverter}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ExpenseTracker"
        component={ExpenseTracker}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="MonthlyExpenseSummary"
        component={MonthlyExpenseSummary}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

export default MainStackNavigator;

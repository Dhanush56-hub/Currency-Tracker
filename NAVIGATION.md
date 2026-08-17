# Navigation Structure

This app now uses a clean, organized navigation structure with separate folders for different concerns.

## Folder Structure

```
navigation/
├── AppNavigator.js       # Main app navigator with NavigationContainer
├── DrawerNavigator.js    # Drawer navigation for main app sections
├── MainStackNavigator.js # Stack navigation for main app flow
├── AuthStackNavigator.js # Stack navigation for authentication
└── index.js             # Export all navigators

screens/
├── AboutUsScreen.js
├── ContactScreen.js
├── CurrencyConverter.js
├── ExpenseTracker.js
├── HistoryScreen.js
├── HomeScreen.js
├── LoginScreen.js
├── RegisterScreen.js
└── firebaseConfig.js
```

## Navigation Flow

1. **AppNavigator** - Root navigator that wraps everything in NavigationContainer
2. **DrawerNavigator** - Main drawer with:
   - Home (MainStackNavigator)
   - About Us
   - Contact
   - Note (HistoryScreen)
3. **MainStackNavigator** - Main app screens:
   - HomeScreen
   - CurrencyConverter
   - ExpenseTracker
4. **AuthStackNavigator** - Authentication flow:
   - LoginScreen
   - RegisterScreen

## Benefits of this structure:

- **Separation of Concerns**: Navigation logic is separate from screens
- **Modular**: Easy to add new navigators or modify existing ones
- **Maintainable**: Clear structure makes it easy to find and update navigation
- **Scalable**: Can easily add more navigators (Tab, Modal, etc.)
- **Clean**: App.js is now very simple and focused

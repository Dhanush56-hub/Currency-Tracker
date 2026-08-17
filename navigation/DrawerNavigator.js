import React, { useState, useEffect } from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { 
  Alert, 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView,
  Dimensions,
  Platform,
  Modal
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { auth } from '../screens/firebaseConfig';
import { signOut } from 'firebase/auth';
import { useTheme } from '../context/ThemeContext';

import MainStackNavigator from './MainStackNavigator';
import MonthlyExpenseSummary from '../screens/MonthlyExpenseSummary';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import VoiceNotesScreen from '../screens/VoiceNotesScreen';
import ProfileScreen from '../screens/ProfileScreen';

const { width } = Dimensions.get('window');

const Drawer = createDrawerNavigator();

// Create a proper component for logout
const LogoutComponent = () => {
  return <View />; // Empty component since logout is handled via listeners
};

// Custom Drawer Content
const CustomDrawerContent = (props) => {
  const { navigation } = props;
  const { theme, isDarkMode } = useTheme();
  const [confirmDialog, setConfirmDialog] = useState({ visible: false, title: '', message: '', onConfirm: null, onCancel: null });
  const [userEmail, setUserEmail] = useState('User');

  useEffect(() => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      setUserEmail(currentUser.email || 'User');
    }
  }, []);

  // Get user's first letter
  const firstLetter = userEmail.charAt(0).toUpperCase();

  const handleLogout = () => {
    // For web, use custom confirm dialog
    if (typeof window !== 'undefined') {
      setConfirmDialog({
        visible: true,
        title: 'Logout',
        message: 'Are you sure you want to logout?',
        onConfirm: async () => {
          setConfirmDialog({ visible: false, title: '', message: '', onConfirm: null, onCancel: null });
          try {
            await signOut(auth);
            // Clear local storage
            try {
              localStorage.clear();
              sessionStorage.clear();
            } catch (e) {
              console.log('Storage clear error:', e);
            }
            window.location.href = '/';
          } catch (error) {
            console.error('Logout error:', error);
          }
        },
        onCancel: () => setConfirmDialog({ visible: false, title: '', message: '', onConfirm: null, onCancel: null })
      });
    } else {
      // For mobile
      Alert.alert(
        "Logout",
        "Are you sure you want to logout?",
        [
          { text: "Cancel", style: "cancel" },
          { 
            text: "Logout", 
            style: "destructive",
            onPress: async () => {
              try {
                await signOut(auth);
              } catch (error) {
                console.error('Logout error:', error);
                Alert.alert('Error', 'Failed to logout');
              }
            }
          }
        ]
      );
    }
  };

  const menuItems = [
    {
      name: 'MainApp',
      title: 'Home',
      icon: 'home',
      iconType: 'MaterialIcons',
      color: '#4CAF50'
    },
    {
      name: 'Profile',
      title: 'My Profile',
      icon: 'person',
      iconType: 'MaterialIcons',
      color: '#667eea'
    },
    {
      name: 'Help',
      title: 'Help & Support',
      icon: 'help-circle',
      iconType: 'Ionicons',
      color: '#00BCD4'
    },
    {
      name: 'VoiceNotes',
      title: 'Voice Notes',
      icon: 'mic',
      iconType: 'MaterialIcons',
      color: '#FF6B35'
    }
  ];

  const renderIcon = (iconType, iconName, color, size = 24) => {
    switch (iconType) {
      case 'MaterialIcons':
        return <MaterialIcons name={iconName} size={size} color={color} />;
      case 'FontAwesome5':
        return <FontAwesome5 name={iconName} size={size} color={color} />;
      case 'Ionicons':
        return <Ionicons name={iconName} size={size} color={color} />;
      default:
        return <MaterialIcons name={iconName} size={size} color={color} />;
    }
  };

  return (
    <LinearGradient
      colors={isDarkMode ? ['#1a1a1a', '#1a1a1a'] : ['#000000', '#000000']}
      style={styles.drawerContainer}
    >
      <SafeAreaView style={styles.drawerContent}>
        {/* Header with User Avatar */}
        <View style={styles.drawerHeader}>
          <View style={styles.userAvatarContainer}>
            <View style={[styles.avatar, { backgroundColor: isDarkMode ? '#404040' : '#667eea' }]}>
              <Text style={styles.avatarText}>{firstLetter}</Text>
            </View>
          </View>
          <Text style={[styles.userName, { color: isDarkMode ? '#fff' : '#fff' }]}>Welcome!</Text>
          <Text style={[styles.userEmail, { color: isDarkMode ? '#B0B0B0' : '#ccc' }]}>{userEmail}</Text>
        </View>

        {/* Menu Items */}
        <View style={styles.menuContainer}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={() => navigation.navigate(item.name)}
            >
              <View style={styles.menuItemContent}>
                <View style={[styles.iconContainer, { backgroundColor: `${item.color}20` }]}>
                  {renderIcon(item.iconType, item.icon, item.color, 22)}
                </View>
                <Text style={[styles.menuText, { color: isDarkMode ? '#fff' : '#fff' }]}>{item.title}</Text>
              </View>
              <MaterialIcons name="arrow-forward-ios" size={16} color={isDarkMode ? '#666' : '#999'} />
            </TouchableOpacity>
          ))}

          {/* Separator */}
          <View style={[styles.separator, { backgroundColor: isDarkMode ? '#404040' : '#333' }]} />

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutItem}
            onPress={handleLogout}
          >
            <View style={styles.menuItemContent}>
              <View style={[styles.iconContainer, { backgroundColor: '#f4433620' }]}>
                <MaterialIcons name="logout" size={22} color="#f44336" />
              </View>
              <Text style={[styles.menuText, { color: '#f44336' }]}>Logout</Text>
            </View>
            <MaterialIcons name="arrow-forward-ios" size={16} color="#f44336" />
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.drawerFooter}>
          <Text style={[styles.footerText, { color: isDarkMode ? '#B0B0B0' : '#999' }]}>Currency Tracker</Text>
          <Text style={[styles.footerSubtext, { color: isDarkMode ? '#666' : '#666' }]}>Version 1.0.0</Text>
        </View>
      </SafeAreaView>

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

const DrawerNavigator = () => {
  return (
    <Drawer.Navigator
      initialRouteName="MainApp"
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { 
          backgroundColor: '#000000',
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 18,
        },
        drawerStyle: {
          width: width * 0.8,
        },
        sceneContainerStyle: {
          backgroundColor: '#fff',
        },
      }}
    >
      <Drawer.Screen 
        name="MainApp" 
        component={MainStackNavigator}
        options={{ 
          title: '💼 Currency Tracker',
          headerStyle: {
            backgroundColor: '#000000',
          },
        }}
      />
      <Drawer.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ 
          title: 'My Profile',
          headerStyle: {
            backgroundColor: '#000000',
          },
        }}
      />
      <Drawer.Screen 
        name="Help" 
        component={HelpSupportScreen}
        options={{ 
          title: 'Help & Support',
          headerStyle: {
            backgroundColor: '#000000',
          },
        }}
      />
      <Drawer.Screen 
        name="VoiceNotes" 
        component={VoiceNotesScreen}
        options={{ 
          title: 'Voice Notes',
          headerStyle: {
            backgroundColor: '#000000',
          },
        }}
      />
      <Drawer.Screen 
        name="Logout" 
        component={LogoutComponent}
        options={{
          drawerItemStyle: { display: 'none' }
        }}
      />
    </Drawer.Navigator>
  );
};

const styles = StyleSheet.create({
  drawerContainer: {
    flex: 1,
  },
  drawerContent: {
    flex: 1,
  },
  drawerHeader: {
    padding: 20,
    paddingTop: 40,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  userAvatarContainer: {
    marginBottom: 15,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#667eea',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  menuContainer: {
    flex: 1,
    paddingTop: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginHorizontal: 10,
    borderRadius: 12,
    marginBottom: 5,
  },
  menuItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  menuText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 10,
    marginHorizontal: 20,
  },
  logoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
  },
  drawerFooter: {
    padding: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  footerText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  footerSubtext: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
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

export default DrawerNavigator;

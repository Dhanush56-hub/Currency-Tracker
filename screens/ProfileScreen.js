// screens/ProfileScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, Modal, Platform, Switch } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { auth } from './firebaseConfig';
import { signOut, updatePassword, deleteUser, sendEmailVerification, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { useTheme } from '../context/ThemeContext';

export default function ProfileScreen({ navigation }) {
  const user = auth.currentUser;
  const { theme, toggleTheme, isDarkMode } = useTheme();
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          onPress: async () => {
            try {
              await signOut(auth);
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const handleSendVerificationEmail = async () => {
    try {
      await sendEmailVerification(user);
      Alert.alert(
        'Success', 
        'Verification email sent! Please check your inbox and click the link. Then come back and tap the button again to refresh.',
        [
          {
            text: 'OK, I will check my email',
            onPress: async () => {
              // Force reload user data
              await auth.currentUser.reload();
              // Force navigation to refresh
              navigation.reset({
                index: 0,
                routes: [{ name: 'MainApp' }],
              });
            }
          }
        ]
      );
    } catch (error) {
      console.error('Send verification error:', error);
      if (error.code === 'auth/too-many-requests') {
        Alert.alert('Error', 'Too many requests. Please wait a few minutes before trying again.');
      } else {
        Alert.alert('Error', 'Failed to send verification email. Please try again later.');
      }
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    try {
      // Re-authenticate user before changing password
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Update password
      await updatePassword(user, newPassword);
      
      Alert.alert('Success', 'Password updated successfully!');
      setShowChangePasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (error) {
      console.error('Change password error:', error);
      
      if (error.code === 'auth/wrong-password') {
        Alert.alert('Error', 'Current password is incorrect');
      } else if (error.code === 'auth/weak-password') {
        Alert.alert('Error', 'New password is too weak');
      } else {
        Alert.alert('Error', 'Failed to change password. Please try again.');
      }
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteConfirmPassword) {
      Alert.alert('Error', 'Please enter your password to confirm');
      return;
    }

    try {
      // Re-authenticate before deleting
      const credential = EmailAuthProvider.credential(user.email, deleteConfirmPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Delete user account
      await deleteUser(user);
      
      Alert.alert('Account Deleted', 'Your account has been permanently deleted.');
      setShowDeleteAccountModal(false);
    } catch (error) {
      console.error('Delete account error:', error);
      
      if (error.code === 'auth/wrong-password') {
        Alert.alert('Error', 'Password is incorrect');
      } else {
        Alert.alert('Error', 'Failed to delete account. Please try again.');
      }
    }
  };

  return (
    <LinearGradient
      colors={isDarkMode ? ['#1a1a1a', '#2d2d2d'] : ['#667eea', '#764ba2']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={[styles.avatarContainer, { backgroundColor: isDarkMode ? '#404040' : '#fff' }]}>
            <Text style={[styles.avatarText, { color: isDarkMode ? '#fff' : '#667eea' }]}>
              {user?.email?.charAt(0).toUpperCase() || '?'}
            </Text>
          </View>
          <Text style={[styles.emailText, { color: isDarkMode ? '#fff' : '#fff' }]}>{user?.email}</Text>
          {!user?.emailVerified ? (
            <View style={styles.verificationContainer}>
              <TouchableOpacity 
                style={styles.verifyButton}
                onPress={handleSendVerificationEmail}
              >
                <MaterialIcons name="warning" size={16} color="#ff9800" />
                <Text style={styles.verifyButtonText}>Send Verification Email</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.refreshButton}
                onPress={async () => {
                  await auth.currentUser.reload();
                  Alert.alert('Refreshed', 'Please close and reopen this screen to see updates');
                }}
              >
                <MaterialIcons name="refresh" size={16} color="#4CAF50" />
                <Text style={styles.refreshButtonText}>Check Status</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.verifiedBadge}>
              <MaterialIcons name="verified" size={16} color="#4CAF50" />
              <Text style={styles.verifiedText}>Email Verified ✓</Text>
            </View>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: isDarkMode ? '#2C2C2C' : '#fff' }]}>
          <Text style={[styles.cardTitle, { color: isDarkMode ? '#fff' : '#333' }]}>Appearance</Text>

          <View style={styles.menuItem}>
            <MaterialIcons name="brightness-6" size={24} color={isDarkMode ? '#fff' : '#667eea'} />
            <Text style={[styles.menuItemText, { color: isDarkMode ? '#fff' : '#333' }]}>Dark Mode</Text>
            <Switch
              value={isDarkMode}
              onValueChange={toggleTheme}
              trackColor={{ false: '#ccc', true: '#667eea' }}
              thumbColor={isDarkMode ? '#fff' : '#f4f3f4'}
            />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: isDarkMode ? '#2C2C2C' : '#fff' }]}>
          <Text style={[styles.cardTitle, { color: isDarkMode ? '#fff' : '#333' }]}>Account Settings</Text>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => setShowChangePasswordModal(true)}
          >
            <MaterialIcons name="lock" size={24} color={isDarkMode ? '#fff' : '#667eea'} />
            <Text style={[styles.menuItemText, { color: isDarkMode ? '#fff' : '#333' }]}>Change Password</Text>
            <MaterialIcons name="chevron-right" size={24} color={isDarkMode ? '#666' : '#999'} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleLogout}
          >
            <MaterialIcons name="logout" size={24} color={isDarkMode ? '#fff' : '#667eea'} />
            <Text style={[styles.menuItemText, { color: isDarkMode ? '#fff' : '#333' }]}>Logout</Text>
            <MaterialIcons name="chevron-right" size={24} color={isDarkMode ? '#666' : '#999'} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.menuItem, styles.dangerItem]}
            onPress={() => setShowDeleteAccountModal(true)}
          >
            <MaterialIcons name="delete-forever" size={24} color="#f44336" />
            <Text style={[styles.menuItemText, styles.dangerText]}>Delete Account</Text>
            <MaterialIcons name="chevron-right" size={24} color={isDarkMode ? '#666' : '#999'} />
          </TouchableOpacity>
        </View>

        <View style={[styles.infoCard, { backgroundColor: isDarkMode ? '#2C2C2C' : 'rgba(255,255,255,0.8)' }]}>
          <Text style={[styles.infoText, { color: isDarkMode ? '#B0B0B0' : '#666' }]}>Account Created: {user?.metadata?.creationTime}</Text>
          <Text style={[styles.infoText, { color: isDarkMode ? '#B0B0B0' : '#666' }]}>Last Sign In: {user?.metadata?.lastSignInTime}</Text>
          <Text style={[styles.infoText, { color: isDarkMode ? '#B0B0B0' : '#666' }]}>Email Verified: {user?.emailVerified ? '✅' : '❌'}</Text>
        </View>
      </ScrollView>

      {/* Change Password Modal */}
      <Modal
        visible={showChangePasswordModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowChangePasswordModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Change Password</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Current Password"
              placeholderTextColor="#999"
              secureTextEntry
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="New Password"
              placeholderTextColor="#999"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Confirm New Password"
              placeholderTextColor="#999"
              secureTextEntry
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowChangePasswordModal(false);
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmNewPassword('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleChangePassword}
              >
                <Text style={styles.confirmButtonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        visible={showDeleteAccountModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowDeleteAccountModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <MaterialIcons name="warning" size={48} color="#f44336" style={styles.warningIcon} />
            <Text style={styles.modalTitle}>Delete Account</Text>
            <Text style={styles.modalWarning}>
              This action cannot be undone. All your data will be permanently deleted.
            </Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Enter your password to confirm"
              placeholderTextColor="#999"
              secureTextEntry
              value={deleteConfirmPassword}
              onChangeText={setDeleteConfirmPassword}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowDeleteAccountModal(false);
                  setDeleteConfirmPassword('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.deleteButton]}
                onPress={handleDeleteAccount}
              >
                <Text style={styles.confirmButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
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
  scrollContent: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  avatarText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#667eea',
  },
  emailText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '600',
  },
  verificationContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  verifyButtonText: {
    color: '#ff9800',
    fontWeight: '600',
    marginLeft: 5,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  refreshButtonText: {
    color: '#4CAF50',
    fontWeight: '600',
    marginLeft: 5,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 10,
  },
  verifiedText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 5,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuItemText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  dangerItem: {
    borderBottomWidth: 0,
  },
  dangerText: {
    color: '#f44336',
  },
  infoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 15,
    padding: 20,
  },
  infoText: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 25,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalWarning: {
    fontSize: 14,
    color: '#f44336',
    marginBottom: 20,
    textAlign: 'center',
  },
  warningIcon: {
    alignSelf: 'center',
    marginBottom: 10,
  },
  modalInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    backgroundColor: '#667eea',
  },
  deleteButton: {
    backgroundColor: '#f44336',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const ContactScreen = () => {
  return (
    <LinearGradient
      colors={['#000000', '#ffffff']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>📞 Contact Us</Text>
        <Text style={styles.text}>
          If you have any questions, feedback, or suggestions, feel free to reach out to us!
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Email:</Text>
          <Text style={styles.value}>currentrack@gmail.com</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Phone:</Text>
          <Text style={styles.value}>+91 8838198799</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Address:</Text>
          <Text style={styles.value}>123 Market Street, Bengaluru, India</Text>
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E90FF',
    marginBottom: 20,
    textAlign: 'center',
  },
  text: {
    color: '#666',
    fontSize: 16,
    marginBottom: 30,
    textAlign: 'center',
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#B0E0E6',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E90FF',
  },
  value: {
    fontSize: 15,
    color: '#333',
    marginTop: 4,
  },
});

export default ContactScreen;

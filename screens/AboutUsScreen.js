import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const AboutUsScreen = () => {
  return (
    <LinearGradient
      colors={['#000000', '#ffffff']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>ℹ️ About Us</Text>
        <Text style={styles.text}>
          Welcome to BidBazaar Tools — your trusted partner for tracking expenses and converting currencies with ease.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>🌟 Our Mission</Text>
          <Text style={styles.value}>
            To simplify money management with intuitive, fast, and secure tools.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>💼 What We Offer</Text>
          <Text style={styles.value}>
            - Real-time currency conversion{'\n'}
            - Easy expense tracking by category{'\n'}
            - Clean and modern UI experience
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>👨‍💻 Developed By</Text>
          <Text style={styles.value}>
            BidBazaar Tools Team, 2025
          </Text>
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

export default AboutUsScreen;

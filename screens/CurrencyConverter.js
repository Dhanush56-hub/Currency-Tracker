import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  Keyboard,
  TouchableWithoutFeedback,
  Dimensions,
  TouchableOpacity,
  Modal,
  FlatList,
  ScrollView,
} from 'react-native';
import CountryFlag from 'react-native-country-flag';
import * as Animatable from 'react-native-animatable';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';

const { height, width } = Dimensions.get('window');

// Comprehensive currency list with 50+ countries
const currencyData = {
  USD: { countryCode: 'US', symbol: '$', name: 'US Dollar' },
  EUR: { countryCode: 'EU', symbol: '€', name: 'Euro' },
  GBP: { countryCode: 'GB', symbol: '£', name: 'British Pound' },
  INR: { countryCode: 'IN', symbol: '₹', name: 'Indian Rupee' },
  JPY: { countryCode: 'JP', symbol: '¥', name: 'Japanese Yen' },
  CAD: { countryCode: 'CA', symbol: 'C$', name: 'Canadian Dollar' },
  AUD: { countryCode: 'AU', symbol: 'A$', name: 'Australian Dollar' },
  CHF: { countryCode: 'CH', symbol: 'Fr', name: 'Swiss Franc' },
  CNY: { countryCode: 'CN', symbol: '¥', name: 'Chinese Yuan' },
  SEK: { countryCode: 'SE', symbol: 'kr', name: 'Swedish Krona' },
  NZD: { countryCode: 'NZ', symbol: 'NZ$', name: 'New Zealand Dollar' },
  MXN: { countryCode: 'MX', symbol: 'Mex$', name: 'Mexican Peso' },
  SGD: { countryCode: 'SG', symbol: 'S$', name: 'Singapore Dollar' },
  HKD: { countryCode: 'HK', symbol: 'HK$', name: 'Hong Kong Dollar' },
  NOK: { countryCode: 'NO', symbol: 'kr', name: 'Norwegian Krone' },
  KRW: { countryCode: 'KR', symbol: '₩', name: 'South Korean Won' },
  TRY: { countryCode: 'TR', symbol: '₺', name: 'Turkish Lira' },
  RUB: { countryCode: 'RU', symbol: '₽', name: 'Russian Ruble' },
  BRL: { countryCode: 'BR', symbol: 'R$', name: 'Brazilian Real' },
  ZAR: { countryCode: 'ZA', symbol: 'R', name: 'South African Rand' },
  DKK: { countryCode: 'DK', symbol: 'kr', name: 'Danish Krone' },
  PLN: { countryCode: 'PL', symbol: 'zł', name: 'Polish Zloty' },
  THB: { countryCode: 'TH', symbol: '฿', name: 'Thai Baht' },
  MYR: { countryCode: 'MY', symbol: 'RM', name: 'Malaysian Ringgit' },
  IDR: { countryCode: 'ID', symbol: 'Rp', name: 'Indonesian Rupiah' },
  HUF: { countryCode: 'HU', symbol: 'Ft', name: 'Hungarian Forint' },
  CZK: { countryCode: 'CZ', symbol: 'Kč', name: 'Czech Koruna' },
  ILS: { countryCode: 'IL', symbol: '₪', name: 'Israeli Shekel' },
  CLP: { countryCode: 'CL', symbol: 'CLP$', name: 'Chilean Peso' },
  PHP: { countryCode: 'PH', symbol: '₱', name: 'Philippine Peso' },
  AED: { countryCode: 'AE', symbol: 'د.إ', name: 'UAE Dirham' },
  SAR: { countryCode: 'SA', symbol: '﷼', name: 'Saudi Riyal' },
  COP: { countryCode: 'CO', symbol: 'COL$', name: 'Colombian Peso' },
  RON: { countryCode: 'RO', symbol: 'lei', name: 'Romanian Leu' },
  TWD: { countryCode: 'TW', symbol: 'NT$', name: 'Taiwan Dollar' },
  PKR: { countryCode: 'PK', symbol: '₨', name: 'Pakistani Rupee' },
  VND: { countryCode: 'VN', symbol: '₫', name: 'Vietnamese Dong' },
  QAR: { countryCode: 'QA', symbol: '﷼', name: 'Qatari Riyal' },
  KWD: { countryCode: 'KW', symbol: 'د.ك', name: 'Kuwaiti Dinar' },
  EGP: { countryCode: 'EG', symbol: 'E£', name: 'Egyptian Pound' },
  BDT: { countryCode: 'BD', symbol: '৳', name: 'Bangladeshi Taka' },
  NGN: { countryCode: 'NG', symbol: '₦', name: 'Nigerian Naira' },
  UAH: { countryCode: 'UA', symbol: '₴', name: 'Ukrainian Hryvnia' },
  PEN: { countryCode: 'PE', symbol: 'S/', name: 'Peruvian Sol' },
  ARS: { countryCode: 'AR', symbol: 'AR$', name: 'Argentine Peso' },
  BGN: { countryCode: 'BG', symbol: 'лв', name: 'Bulgarian Lev' },
  HRK: { countryCode: 'HR', symbol: 'kn', name: 'Croatian Kuna' },
  ISK: { countryCode: 'IS', symbol: 'kr', name: 'Icelandic Krona' },
  KES: { countryCode: 'KE', symbol: 'KSh', name: 'Kenyan Shilling' },
  LKR: { countryCode: 'LK', symbol: '₨', name: 'Sri Lankan Rupee' },
  MAD: { countryCode: 'MA', symbol: 'د.م.', name: 'Moroccan Dirham' },
  UYU: { countryCode: 'UY', symbol: '$U', name: 'Uruguayan Peso' },
  NPR: { countryCode: 'NP', symbol: '₨', name: 'Nepalese Rupee' },
  OMR: { countryCode: 'OM', symbol: '﷼', name: 'Omani Rial' },
};

const currencyList = Object.keys(currencyData).sort();

export default function CurrencyConverter({ navigation }) {
  const [amount, setAmount] = useState('');
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('INR');
  const [convertedAmount, setConvertedAmount] = useState(null);
  const [showFromModal, setShowFromModal] = useState(false);
  const [showToModal, setShowToModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleConvert = async () => {
    if (!amount) return;

    try {
      const response = await fetch(
        `https://api.exchangerate-api.com/v4/latest/${fromCurrency}`
      );
      const data = await response.json();
      const rate = data.rates[toCurrency];
      const result = parseFloat(amount) * rate;
      setConvertedAmount(result.toFixed(2));
    } catch (error) {
      alert('Conversion failed. Try again.');
    }
  };

  const handleSwapCurrencies = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);
    if (convertedAmount) {
      setAmount(convertedAmount);
      setConvertedAmount(amount);
    }
  };

  const filterCurrencies = (query) => {
    if (!query) return currencyList;
    return currencyList.filter(currency => {
      const currencyInfo = currencyData[currency];
      return (
        currency.toLowerCase().includes(query.toLowerCase()) ||
        currencyInfo.name.toLowerCase().includes(query.toLowerCase()) ||
        currencyInfo.symbol.toLowerCase().includes(query.toLowerCase())
      );
    });
  };

  const CurrencyModal = ({ visible, onClose, selectedCurrency, onSelect, title }) => {
    const [localSearch, setLocalSearch] = useState('');
    const filteredCurrencies = filterCurrencies(localSearch);

    return (
      <Modal
        visible={visible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{title}</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <MaterialIcons name="search" size={24} color="#666" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search currency, code, or country..."
                placeholderTextColor="#999"
                value={localSearch}
                onChangeText={setLocalSearch}
                autoFocus
              />
              {localSearch ? (
                <TouchableOpacity onPress={() => setLocalSearch('')}>
                  <MaterialIcons name="clear" size={20} color="#666" />
                </TouchableOpacity>
              ) : null}
            </View>

            <FlatList
              data={filteredCurrencies}
              keyExtractor={(item) => item}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <MaterialIcons name="search-off" size={48} color="#ccc" />
                  <Text style={styles.emptyText}>No currencies found</Text>
                </View>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.currencyItem,
                    selectedCurrency === item && styles.selectedCurrencyItem
                  ]}
                  onPress={() => {
                    onSelect(item);
                    setLocalSearch('');
                    onClose();
                  }}
                >
                  <View style={styles.currencyItemLeft}>
                    <CountryFlag
                      isoCode={currencyData[item].countryCode}
                      size={28}
                      style={styles.flag}
                    />
                    <View style={styles.currencyInfo}>
                      <Text style={styles.currencyCode}>{item}</Text>
                      <Text style={styles.currencyName}>{currencyData[item].name}</Text>
                    </View>
                  </View>
                  <Text style={styles.currencySymbol}>{currencyData[item].symbol}</Text>
                  {selectedCurrency === item && (
                    <MaterialIcons name="check-circle" size={24} color="#4CAF50" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <LinearGradient colors={['#000000', '#ffffff']} style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.navigate('HomeScreen')}
          >
            <Ionicons name="arrow-back" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerText}>💱 Currency Converter</Text>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.label}>Amount</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              placeholder="Enter amount"
              placeholderTextColor="#aaa"
            />

            {/* From Currency Selector */}
            <Text style={styles.label}>From</Text>
            <TouchableOpacity 
              style={styles.currencySelector}
              onPress={() => setShowFromModal(true)}
            >
              <View style={styles.currencySelectorLeft}>
                <CountryFlag
                  isoCode={currencyData[fromCurrency].countryCode}
                  size={32}
                />
                <View style={styles.currencySelectorInfo}>
                  <Text style={styles.currencySelectorCode}>{fromCurrency}</Text>
                  <Text style={styles.currencySelectorName}>{currencyData[fromCurrency].name}</Text>
                </View>
              </View>
              <MaterialIcons name="arrow-drop-down" size={30} color="#666" />
            </TouchableOpacity>

            {/* Swap Button */}
            <TouchableOpacity 
              style={styles.swapButton}
              onPress={handleSwapCurrencies}
            >
              <MaterialIcons name="swap-vert" size={32} color="#1E90FF" />
            </TouchableOpacity>

            {/* To Currency Selector */}
            <Text style={styles.label}>To</Text>
            <TouchableOpacity 
              style={styles.currencySelector}
              onPress={() => setShowToModal(true)}
            >
              <View style={styles.currencySelectorLeft}>
                <CountryFlag
                  isoCode={currencyData[toCurrency].countryCode}
                  size={32}
                />
                <View style={styles.currencySelectorInfo}>
                  <Text style={styles.currencySelectorCode}>{toCurrency}</Text>
                  <Text style={styles.currencySelectorName}>{currencyData[toCurrency].name}</Text>
                </View>
              </View>
              <MaterialIcons name="arrow-drop-down" size={30} color="#666" />
            </TouchableOpacity>

            {/* Convert Button */}
            <Animatable.View animation="pulse" duration={1000} iterationCount="infinite">
              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}
                onPress={handleConvert}
              >
                <FontAwesome name="exchange" size={20} color="#fff" style={{ marginRight: 10 }} />
                <Text style={styles.buttonText}>Convert</Text>
              </Pressable>
            </Animatable.View>

            {/* Result */}
            {convertedAmount && (
              <Animatable.View animation="fadeInUp" delay={300} style={styles.resultContainer}>
                <Text style={styles.resultLabel}>Converted Amount</Text>
                <Text style={styles.result}>
                  {currencyData[toCurrency].symbol} {convertedAmount}
                </Text>
                <Text style={styles.resultSubtext}>
                  {amount} {fromCurrency} = {convertedAmount} {toCurrency}
                </Text>
              </Animatable.View>
            )}
          </View>
        </ScrollView>

        <Text style={styles.footer}>Currency Tracker © 2026</Text>

        {/* Currency Selection Modals */}
        <CurrencyModal
          visible={showFromModal}
          onClose={() => setShowFromModal(false)}
          selectedCurrency={fromCurrency}
          onSelect={setFromCurrency}
          title="Select Source Currency"
        />
        
        <CurrencyModal
          visible={showToModal}
          onClose={() => setShowToModal(false)}
          selectedCurrency={toCurrency}
          onSelect={setToCurrency}
          title="Select Target Currency"
        />
      </LinearGradient>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    paddingTop: 40,
    paddingBottom: 10,
  },
  backButton: {
    marginBottom: 10,
    marginLeft: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#ffffffcc',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
    marginVertical: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 18,
    backgroundColor: '#f9f9f9',
    color: '#111',
  },
  currencySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  currencySelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  currencySelectorInfo: {
    marginLeft: 12,
  },
  currencySelectorCode: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
  },
  currencySelectorName: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  swapButton: {
    alignSelf: 'center',
    backgroundColor: '#E3F2FD',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 10,
    shadowColor: '#1E90FF',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  button: {
    flexDirection: 'row',
    backgroundColor: '#1E90FF',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultContainer: {
    marginTop: 24,
    backgroundColor: '#E8F5E9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  resultLabel: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '600',
    marginBottom: 8,
  },
  result: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1B5E20',
    marginBottom: 4,
  },
  resultSubtext: {
    fontSize: 14,
    color: '#558B2F',
    marginTop: 4,
  },
  footer: {
    textAlign: 'center',
    color: '#444',
    fontSize: 13,
    marginBottom: 10,
  },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: height * 0.85,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    margin: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    paddingVertical: 8,
  },
  currencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  selectedCurrencyItem: {
    backgroundColor: '#E8F5E9',
  },
  currencyItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flag: {
    marginRight: 12,
  },
  currencyInfo: {
    flex: 1,
  },
  currencyCode: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111',
  },
  currencyName: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E90FF',
    marginRight: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 12,
  },
});

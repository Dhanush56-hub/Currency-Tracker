// screens/VoiceNotesScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
  TextInput,
  Dimensions,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';

// Conditional imports for different platforms
let Audio = null;
let AssemblyAI = null;

try {
  if (Platform.OS !== 'web') {
    Audio = require('expo-av').Audio;
  }
  // AssemblyAI works on all platforms
  const assemblyaiModule = require('assemblyai');
  AssemblyAI = assemblyaiModule.AssemblyAI;
} catch (error) {
  console.log('Some dependencies not available:', error.message);
}

const { width } = Dimensions.get('window');

// Configuration with fallback
const ASSEMBLYAI_CONFIG = {
  API_KEY: 'your_assemblyai_api_key_here',
  TRANSCRIPTION_CONFIG: {
    speaker_labels: true,
    punctuate: true,
    format_text: true,
    language_detection: true,
  }
};

const validateAPIKey = (apiKey) => {
  return apiKey && apiKey !== 'your_assemblyai_api_key_here' && apiKey.length > 20;
};

export default function VoiceNotesScreen() {
  const [notes, setNotes] = useState([]);
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(null);
  const [transcriptionProgress, setTranscriptionProgress] = useState('');
  const [textNote, setTextNote] = useState('');
  const [showTextInput, setShowTextInput] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [isWebRecording, setIsWebRecording] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ visible: false, title: '', message: '', onConfirm: null, onCancel: null });

  const assemblyAIClient = useRef(null);
  const webRecognitionRef = useRef(null);

  // Initialize AssemblyAI client
  useEffect(() => {
    if (AssemblyAI && validateAPIKey(ASSEMBLYAI_CONFIG.API_KEY)) {
      assemblyAIClient.current = new AssemblyAI({
        apiKey: ASSEMBLYAI_CONFIG.API_KEY,
      });
    }
  }, []);

  // Load saved notes on mount
  useEffect(() => {
    loadNotes();
    setupAudioMode();
    
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  const setupAudioMode = async () => {
    try {
      if (Audio && Platform.OS !== 'web') {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          playThroughEarpieceAndroid: false,
          staysActiveInBackground: true,
        });
      }
    } catch (error) {
      console.error('Failed to setup audio mode:', error);
    }
  };

  const loadNotes = async () => {
    try {
      const userEmail = await AsyncStorage.getItem('userEmail') || 'default_user';
      const storedNotes = await AsyncStorage.getItem(`voice_notes_${userEmail}`);
      console.log(`Loading notes for user: ${userEmail}`);
      if (storedNotes) {
        const parsedNotes = JSON.parse(storedNotes);
        console.log(`Loaded ${parsedNotes.length} notes from storage`);
        setNotes(parsedNotes);
      } else {
        console.log('No stored notes found');
        setNotes([]);
      }
    } catch (error) {
      console.error('Error loading notes:', error);
      setNotes([]); // Fallback to empty array
    }
  };

  const saveNotes = async (updatedNotes) => {
    try {
      const userEmail = await AsyncStorage.getItem('userEmail') || 'default_user';
      const notesString = JSON.stringify(updatedNotes);
      await AsyncStorage.setItem(`voice_notes_${userEmail}`, notesString);
      console.log(`Saved ${updatedNotes.length} notes to storage for user: ${userEmail}`);
    } catch (error) {
      console.error('Error saving notes:', error);
      throw error; // Re-throw so calling functions know it failed
    }
  };

  const startRecording = async () => {
    // Web Speech API for browser
    if (Platform.OS === 'web') {
      startWebSpeechRecognition();
      return;
    }

    // Native audio recording for mobile
    if (!Audio) {
      Alert.alert('Not Available', 'Audio recording is not available on this platform.');
      return;
    }

    try {
      // Request permissions
      if (Platform.OS !== 'web') {
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Please enable microphone access to record voice notes.');
          return;
        }
      }

      // Prepare recording
      const recordingOptions = {
        android: {
          extension: '.m4a',
          outputFormat: Audio?.RECORDING_OPTION_ANDROID_OUTPUT_FORMAT_MPEG_4,
          audioEncoder: Audio?.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_AAC,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio?.RECORDING_OPTION_IOS_OUTPUT_FORMAT_MPEG4AAC,
          audioQuality: Audio?.RECORDING_OPTION_IOS_AUDIO_QUALITY_HIGH,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm;codecs=opus',
          bitsPerSecond: 128000,
        },
      };

      const { recording: newRecording } = await Audio.Recording.createAsync(recordingOptions);
      setRecording(newRecording);
      setIsRecording(true);

    } catch (error) {
      console.error('Failed to start recording:', error);
      Alert.alert('Error', 'Failed to start recording. Please try again.');
    }
  };

  const stopRecording = async () => {
    // Stop web speech recognition
    if (Platform.OS === 'web' && isWebRecording) {
      stopWebSpeechRecognition();
      return;
    }

    // Stop native recording
    try {
      setIsRecording(false);
      setIsTranscribing(true);
      setTranscriptionProgress('Stopping recording...');

      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();

      setTranscriptionProgress('Processing audio...');
      
      // Transcribe with AssemblyAI
      await transcribeAudio(uri);

      setRecording(null);
    } catch (error) {
      console.error('Failed to stop recording:', error);
      Alert.alert('Error', 'Failed to process recording.');
      setIsTranscribing(false);
    }
  };

  const transcribeAudio = async (audioUri) => {
    if (!assemblyAIClient.current) {
      // Fallback: Create note without transcription
      const newNote = {
        id: Date.now(),
        audioUri: audioUri,
        transcription: 'Transcription not available (API key not configured)',
        timestamp: new Date().toLocaleString(),
        type: 'voice',
        duration: '0:00',
      };
      
      const updatedNotes = [newNote, ...notes];
      setNotes(updatedNotes);
      await saveNotes(updatedNotes);
      setIsTranscribing(false);
      return;
    }

    try {
      setTranscriptionProgress('Uploading to AssemblyAI...');

      // For mobile platforms, we need to handle file upload differently
      let audioData;
      if (Platform.OS === 'web') {
        const response = await fetch(audioUri);
        audioData = await response.blob();
      } else {
        // For mobile, read the file as base64 or use file URI directly
        audioData = audioUri;
      }

      setTranscriptionProgress('Transcribing audio...');
      
      const config = {
        audio_url: audioData,
        ...ASSEMBLYAI_CONFIG.TRANSCRIPTION_CONFIG,
      };

      const transcript = await assemblyAIClient.current.transcripts.create(config);
      
      // Poll for completion
      let finalTranscript = transcript;
      while (finalTranscript.status !== 'completed' && finalTranscript.status !== 'error') {
        setTranscriptionProgress(`Transcribing... ${finalTranscript.status}`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        finalTranscript = await assemblyAIClient.current.transcripts.get(transcript.id);
      }

      if (finalTranscript.status === 'error') {
        throw new Error(finalTranscript.error);
      }

      // Create note with transcription
      const newNote = {
        id: Date.now(),
        audioUri: audioUri,
        transcription: finalTranscript.text || 'No speech detected',
        timestamp: new Date().toLocaleString(),
        type: 'voice',
        duration: formatDuration(finalTranscript.audio_duration),
        confidence: finalTranscript.confidence,
        words: finalTranscript.words, // Store for advanced features
      };

      const updatedNotes = [newNote, ...notes];
      setNotes(updatedNotes);
      await saveNotes(updatedNotes);
      
      Alert.alert('Success', 'Voice note saved with transcription!');

    } catch (error) {
      console.error('Transcription error:', error);
      
      // Save note without transcription as fallback
      const newNote = {
        id: Date.now(),
        audioUri: audioUri,
        transcription: `Transcription failed: ${error.message}`,
        timestamp: new Date().toLocaleString(),
        type: 'voice',
        duration: 'Unknown',
      };
      
      const updatedNotes = [newNote, ...notes];
      setNotes(updatedNotes);
      await saveNotes(updatedNotes);
      
      Alert.alert('Note Saved', 'Voice note saved, but transcription failed. Audio is still available.');
    } finally {
      setIsTranscribing(false);
      setTranscriptionProgress('');
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Web Speech API functions
  const startWebSpeechRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      Alert.alert('Not Supported', 'Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsWebRecording(true);
      setIsRecording(true);
      setTranscriptionProgress('🎤 Listening... Speak now!');
    };

    recognition.onresult = (event) => {
      const result = event.results[0];
      if (result && result[0]) {
        const transcript = result[0].transcript;
        const confidence = result[0].confidence;
        
        setTranscriptionProgress('Processing speech...');
        
        // Create note with web speech result
        const newNote = {
          id: Date.now(),
          transcription: transcript,
          timestamp: new Date().toLocaleString(),
          type: 'voice',
          confidence: confidence,
          source: 'Web Speech API',
        };

        const updatedNotes = [newNote, ...notes];
        setNotes(updatedNotes);
        saveNotes(updatedNotes);
        
        setTranscriptionProgress('');
        Alert.alert('Success', 'Voice note saved successfully!');
      }
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsWebRecording(false);
      setIsRecording(false);
      setTranscriptionProgress('');
      
      if (event.error === 'no-speech') {
        Alert.alert('No Speech', 'No speech detected. Please try again.');
      } else if (event.error === 'not-allowed') {
        Alert.alert('Permission Denied', 'Microphone access is required. Please allow access and try again.');
      } else {
        Alert.alert('Error', `Speech recognition failed: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsWebRecording(false);
      setIsRecording(false);
      if (transcriptionProgress && !transcriptionProgress.includes('Processing')) {
        setTranscriptionProgress('');
      }
    };

    webRecognitionRef.current = recognition;
    recognition.start();
  };

  const stopWebSpeechRecognition = () => {
    if (webRecognitionRef.current) {
      webRecognitionRef.current.stop();
    }
    setIsWebRecording(false);
    setIsRecording(false);
    setTranscriptionProgress('');
  };

  const playAudio = async (audioUri, noteId) => {
    if (!Audio) {
      Alert.alert('Not Available', 'Audio playback is not available on this platform.');
      return;
    }

    try {
      // Stop any currently playing sound
      if (sound) {
        await sound.unloadAsync();
        setSound(null);
        setIsPlaying(null);
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: true }
      );

      setSound(newSound);
      setIsPlaying(noteId);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          setIsPlaying(null);
          newSound.unloadAsync();
          setSound(null);
        }
      });

    } catch (error) {
      console.error('Error playing audio:', error);
      Alert.alert('Error', 'Could not play audio file.');
    }
  };

  const stopAudio = async () => {
    if (sound) {
      await sound.stopAsync();
      await sound.unloadAsync();
      setSound(null);
      setIsPlaying(null);
    }
  };

  const addTextNote = () => {
    if (textNote.trim()) {
      const newNote = {
        id: Date.now(),
        transcription: textNote.trim(),
        timestamp: new Date().toLocaleString(),
        type: 'text',
      };

      const updatedNotes = [newNote, ...notes];
      setNotes(updatedNotes);
      saveNotes(updatedNotes);
      setTextNote('');
      setShowTextInput(false);
    }
  };

  const editNote = (note) => {
    setEditingNote(note);
    setTextNote(note.transcription);
    setShowTextInput(true);
  };

  const saveEditedNote = () => {
    if (editingNote && textNote.trim()) {
      const updatedNotes = notes.map(note => 
        note.id === editingNote.id 
          ? { ...note, transcription: textNote.trim(), edited: true }
          : note
      );
      
      setNotes(updatedNotes);
      saveNotes(updatedNotes);
      setEditingNote(null);
      setTextNote('');
      setShowTextInput(false);
    }
  };

  const deleteNote = async (noteId) => {
    console.log('Starting delete process for note ID:', noteId);
    console.log('Current notes count:', notes.length);
    
    try {
      // For web, use custom confirm dialog
      let shouldDelete = false;
      
      if (Platform.OS === 'web') {
        shouldDelete = await new Promise((resolve) => {
          setConfirmDialog({
            visible: true,
            title: 'Delete Note',
            message: 'Are you sure you want to delete this note?',
            onConfirm: () => { setConfirmDialog({ visible: false, title: '', message: '', onConfirm: null, onCancel: null }); resolve(true); },
            onCancel: () => { setConfirmDialog({ visible: false, title: '', message: '', onConfirm: null, onCancel: null }); resolve(false); }
          });
        });
      } else {
        // Use Alert.alert for mobile
        Alert.alert(
          'Delete Note',
          'Are you sure you want to delete this note?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () => {
                performDelete(noteId);
              }
            }
          ]
        );
        return; // Exit early for mobile since Alert.alert is async
      }
      
      if (shouldDelete) {
        performDelete(noteId);
      }
    } catch (error) {
      console.error('Error in deleteNote:', error);
      alert('Failed to delete note. Please try again.');
    }
  };

  const performDelete = async (noteId) => {
    try {
      console.log('Performing delete for note ID:', noteId);
      const updatedNotes = notes.filter(note => {
        console.log('Checking note:', note.id, 'against target:', noteId, 'match:', note.id !== noteId);
        return note.id !== noteId;
      });
      
      console.log('Filtered notes count:', updatedNotes.length);
      console.log('Setting new notes state...');
      
      setNotes(updatedNotes);
      await saveNotes(updatedNotes);
      console.log('Note deleted successfully, remaining notes:', updatedNotes.length);
      
      // Show success message
      if (Platform.OS === 'web') {
        console.log('Note deleted successfully!');
      } else {
        Alert.alert('Success', 'Note deleted successfully!');
      }
    } catch (error) {
      console.error('Error deleting note:', error);
      if (Platform.OS === 'web') {
        alert('Failed to delete note. Please try again.');
      } else {
        Alert.alert('Error', 'Failed to delete note. Please try again.');
      }
    }
  };

  const renderNote = (note) => (
    <View key={note.id} style={styles.noteCard}>
      <View style={styles.noteHeader}>
        <View style={styles.noteTypeContainer}>
          <Ionicons 
            name={note.type === 'voice' ? 'mic' : 'document-text'} 
            size={20} 
            color={note.type === 'voice' ? '#FF6B35' : '#4ECDC4'} 
          />
          <Text style={styles.noteType}>
            {note.type === 'voice' ? 'Voice Note' : 'Text Note'}
          </Text>
          {note.duration && (
            <Text style={styles.noteDuration}>{note.duration}</Text>
          )}
        </View>
        
        <View style={styles.noteActions}>
          <TouchableOpacity onPress={() => editNote(note)} style={styles.actionButton}>
            <MaterialIcons name="edit" size={18} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => {
              console.log('Delete button pressed for note ID:', note.id);
              deleteNote(note.id);
            }} 
            style={styles.actionButton}
          >
            <MaterialIcons name="delete" size={18} color="#f44336" />
          </TouchableOpacity>
        </View>
      </View>

      {note.audioUri && (
        <TouchableOpacity 
          style={styles.playButton}
          onPress={() => isPlaying === note.id ? stopAudio() : playAudio(note.audioUri, note.id)}
        >
          <Ionicons 
            name={isPlaying === note.id ? 'stop' : 'play'} 
            size={24} 
            color="#fff" 
          />
          <Text style={styles.playButtonText}>
            {isPlaying === note.id ? 'Stop' : 'Play'}
          </Text>
        </TouchableOpacity>
      )}

      <Text style={styles.noteText}>{note.transcription}</Text>
      
      <View style={styles.noteFooter}>
        <Text style={styles.timestamp}>{note.timestamp}</Text>
        {note.confidence && (
          <Text style={styles.confidence}>
            Confidence: {Math.round(note.confidence * 100)}%
          </Text>
        )}
        {note.edited && <Text style={styles.editedLabel}>Edited</Text>}
      </View>
    </View>
  );

  return (
    <LinearGradient colors={['#000000', '#1a1a2e', '#16213e']} style={styles.container}>
      <Text style={styles.title}>🎤 Voice Notes</Text>
      
      {/* Recording Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[styles.recordButton, isRecording && styles.recordingActive]}
          onPress={isRecording ? stopRecording : startRecording}
          disabled={isTranscribing}
        >
          <LinearGradient
            colors={isRecording ? ['#f44336', '#d32f2f'] : ['#FF6B35', '#FF8E53']}
            style={styles.recordButtonGradient}
          >
            <MaterialIcons 
              name={isRecording ? 'stop' : 'mic'} 
              size={32} 
              color="#fff" 
            />
          </LinearGradient>
          <Text style={styles.recordButtonText}>
            {isRecording ? 'Tap to Stop Recording' : (Platform.OS === 'web' ? 'Tap to Record (Voice)' : 'Tap to Record')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.textNoteButton]}
          onPress={() => setShowTextInput(!showTextInput)}
        >
          <MaterialIcons name="edit" size={24} color="#4ECDC4" />
          <Text style={styles.textNoteButtonText}>Add Text Note</Text>
        </TouchableOpacity>
      </View>

      {/* Transcription Progress */}
      {isTranscribing && (
        <View style={styles.progressContainer}>
          <ActivityIndicator size="small" color="#FF6B35" />
          <Text style={styles.progressText}>{transcriptionProgress}</Text>
        </View>
      )}

      {/* Text Input */}
      {showTextInput && (
        <View style={styles.textInputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Type your note here..."
            placeholderTextColor="#999"
            value={textNote}
            onChangeText={setTextNote}
            multiline
            numberOfLines={3}
          />
          <View style={styles.textInputButtons}>
            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => {
                setShowTextInput(false);
                setEditingNote(null);
                setTextNote('');
              }}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.saveTextButton}
              onPress={editingNote ? saveEditedNote : addTextNote}
            >
              <Text style={styles.saveTextButtonText}>
                {editingNote ? 'Update' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Notes List */}
      <ScrollView style={styles.notesList} showsVerticalScrollIndicator={false}>
        {notes.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialIcons name="mic-none" size={80} color="rgba(255,255,255,0.3)" />
            <Text style={styles.emptyStateText}>No notes yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Tap the microphone to record your first voice note
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.notesCountText}>Total Notes: {notes.length}</Text>
            {notes.map(renderNote)}
          </>
        )}
      </ScrollView>

      {/* Status Info for Web */}
      {Platform.OS === 'web' && (
        <View style={styles.webInfoContainer}>
          <Text style={styles.webInfoText}>
            🌐 Web version uses browser speech recognition
          </Text>
        </View>
      )}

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
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 30,
  },
  controlsContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  recordButton: {
    alignItems: 'center',
    marginBottom: 15,
  },
  recordingActive: {
    // Add any additional styling for active recording state
  },
  recordButtonGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  recordButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  textNoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(78, 205, 196, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  textNoteButtonText: {
    color: '#4ECDC4',
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    marginBottom: 20,
  },
  progressText: {
    color: '#FF6B35',
    marginLeft: 10,
    fontSize: 14,
  },
  textInputContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
  },
  textInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    marginBottom: 15,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  textInputButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    backgroundColor: 'rgba(244, 67, 54, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f44336',
  },
  cancelButtonText: {
    color: '#f44336',
    fontWeight: '500',
  },
  saveTextButton: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  saveTextButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  notesList: {
    flex: 1,
  },
  notesCountText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 15,
    fontStyle: 'italic',
  },
  noteCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  noteTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  noteType: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  noteDuration: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  noteActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 5,
    marginLeft: 10,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B35',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  playButtonText: {
    color: '#fff',
    marginLeft: 5,
    fontSize: 14,
    fontWeight: '500',
  },
  noteText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333',
    marginBottom: 10,
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  timestamp: {
    fontSize: 12,
    color: '#666',
  },
  confidence: {
    fontSize: 12,
    color: '#4CAF50',
  },
  editedLabel: {
    fontSize: 12,
    color: '#FF9800',
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyStateText: {
    fontSize: 24,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 40,
  },
  webInfoContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(78, 205, 196, 0.2)',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  webInfoText: {
    color: '#4ECDC4',
    fontSize: 12,
    textAlign: 'center',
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
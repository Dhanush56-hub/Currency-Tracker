// config/assemblyAIConfig.js

// AssemblyAI Configuration
export const ASSEMBLYAI_CONFIG = {
  // Replace with your actual AssemblyAI API key
  API_KEY: 'your_assemblyai_api_key_here',
  
  // Base URL for AssemblyAI API
  BASE_URL: 'https://api.assemblyai.com/v2',
  
  // Default transcription settings
  TRANSCRIPTION_CONFIG: {
    // Enable speaker labels (who is speaking)
    speaker_labels: true,
    
    // Maximum number of speakers to detect
    speakers_expected: 2,
    
    // Enable punctuation in the transcript
    punctuate: true,
    
    // Format text for better readability
    format_text: true,
    
    // Enable automatic language detection
    language_detection: true,
    
    // Boost accuracy for common words/phrases
    word_boost: ["expense", "cost", "money", "payment", "bill", "receipt"],
    
    // Filter profanity (optional)
    filter_profanity: false,
    
    // Auto highlight important phrases
    auto_highlights: true,
    
    // Enable content safety detection
    content_safety: false,
    
    // Enable topic detection
    iab_categories: true,
    
    // Enable sentiment analysis
    sentiment_analysis: true,
    
    // Enable entity detection (names, dates, etc.)
    entity_detection: true
  },
  
  // Supported audio formats
  SUPPORTED_FORMATS: ['.m4a', '.mp3', '.wav', '.flac', '.opus', '.webm'],
  
  // Maximum file size (in MB)
  MAX_FILE_SIZE: 50,
  
  // Polling interval for checking transcription status (in ms)
  POLLING_INTERVAL: 1000,
  
  // Maximum polling attempts
  MAX_POLLING_ATTEMPTS: 120 // 2 minutes at 1 second intervals
};

// Helper function to validate API key
export const validateAPIKey = (apiKey) => {
  if (!apiKey || apiKey === 'your_assemblyai_api_key_here') {
    return false;
  }
  // Basic format check for AssemblyAI API keys
  return apiKey.length > 20;
};

// Helper function to get headers for API requests
export const getAPIHeaders = (apiKey) => ({
  'Authorization': apiKey,
  'Content-Type': 'application/json',
});

// Helper function to check if file format is supported
export const isSupportedFormat = (filename) => {
  const extension = filename.toLowerCase().substring(filename.lastIndexOf('.'));
  return ASSEMBLYAI_CONFIG.SUPPORTED_FORMATS.includes(extension);
};

// Setup instructions for users
export const SETUP_INSTRUCTIONS = {
  title: "AssemblyAI Setup Instructions",
  steps: [
    {
      step: 1,
      title: "Create AssemblyAI Account",
      description: "Go to https://www.assemblyai.com and sign up for a free account",
      details: "AssemblyAI offers free credits to get started with voice transcription"
    },
    {
      step: 2,
      title: "Get API Key",
      description: "Navigate to your dashboard and copy your API key",
      details: "Look for 'API Keys' in your dashboard settings"
    },
    {
      step: 3,
      title: "Update Configuration",
      description: "Replace 'your_assemblyai_api_key_here' with your actual API key",
      details: "Edit the config/assemblyAIConfig.js file"
    },
    {
      step: 4,
      title: "Test Voice Notes",
      description: "Try recording a voice note to test the integration",
      details: "The transcription should appear automatically after recording"
    }
  ],
  
  pricing: {
    free_tier: "3 hours of audio per month",
    paid_tier: "$0.00065 per second of audio (~$2.34 per hour)",
    features: [
      "Real-time transcription",
      "Speaker identification", 
      "Punctuation and formatting",
      "Language detection",
      "Sentiment analysis",
      "Content moderation"
    ]
  },
  
  support: {
    docs: "https://www.assemblyai.com/docs/",
    community: "https://discord.gg/assemblyai",
    email: "support@assemblyai.com"
  }
};
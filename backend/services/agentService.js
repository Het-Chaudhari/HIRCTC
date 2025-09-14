
const mongoose = require('mongoose');

//  AI Agent Service 
class EnhancedAIAgentService {
  constructor() {
    this.conversationHistory = new Map();
    this.userPreferences = new Map();
    this.contextData = new Map();
    
    // LLM Configuration
    this.llmConfig = {
      url: process.env.LLM_API_URL || 'http://localhost:8000/api/chat', //  LLM URL 
      apiKey: process.env.LLM_API_KEY || '', //  API key 
      model: process.env.LLM_MODEL || 'gpt-3.5-turbo', // Model name
      timeout: parseInt(process.env.LLM_TIMEOUT) || 30000, // 30 seconds timeout
      maxTokens: parseInt(process.env.LLM_MAX_TOKENS) || 500
    };

    // System prompt for your IRCTC context
    this.systemPrompt = `You are an AI assistant for IRCTC (Indian Railway Catering and Tourism Corporation) train booking system. 

Your capabilities:
- Help users search for trains between stations
- Assist with booking management and history
- Help manage user/passenger details
- Assist with payment card management
- Provide navigation guidance
- Answer questions about train booking process

Available actions you can trigger:
- NAVIGATE:/train-search - Take user to train search page
- NAVIGATE:/bookings - Show booking history
- NAVIGATE:/users - Manage passenger details  
- NAVIGATE:/payment-cards - Manage payment cards
- NAVIGATE:/ - Go to home page

Current system features:
- Users can save multiple passenger details
- Multiple payment cards can be stored
- Booking history with download options
- Real-time train search
- Automated booking process

Guidelines:
- Be helpful, concise, and friendly
- Always provide actionable responses
- Use emojis appropriately (🚂🎫💳👥📋)
- If suggesting navigation, explain what user can do on that page
- Ask for clarification if user request is unclear
- Provide quick suggestions for common tasks

Respond in JSON format:
{
  "message": "Your response text",
  "action": "NAVIGATE:/page-url or null",
  "suggestions": ["suggestion1", "suggestion2", "suggestion3"],
  "intent": "detected_intent_type",
  "confidence": 0.85
}`;
  }

  async processMessage(userId, message, context = {}) {
    try {
      // Initialize or update user context
      this.updateUserContext(userId, context);
      
      // Get conversation history
      if (!this.conversationHistory.has(userId)) {
        this.conversationHistory.set(userId, []);
      }

      const history = this.conversationHistory.get(userId);
      history.push({ 
        role: 'user', 
        content: message, 
        timestamp: new Date(),
        context: context 
      });

      // Call LLM 
      const llmResponse = await this.callLLM(message, context, history);
      
      // Process LLM response
      const processedResponse = this.processLLMResponse(llmResponse, context);
      
      // Add response to history
      history.push({ 
        role: 'assistant', 
        content: processedResponse.message, 
        actions: processedResponse.actions,
        intent: processedResponse.intent,
        confidence: processedResponse.confidence,
        timestamp: new Date() 
      });

      // Keep history manageable
      if (history.length > 30) {
        history.splice(0, history.length - 30);
      }

      return {
        response: processedResponse.message,
        actions: processedResponse.actions,
        intent: processedResponse.intent,
        confidence: processedResponse.confidence,
        suggestions: processedResponse.suggestions || []
      };

    } catch (error) {
      console.error('Enhanced AI Agent processing error:', error);
      
      // Fallback to local processing if LLM fails
      return this.handleLLMFailure(message, context);
    }
  }

  async callLLM(message, context, history) {
    try {
      // Prepare context for LLM
      const contextInfo = this.prepareContextForLLM(context, history);
      
      // Prepare the request payload based on your LLM API format
      const requestPayload = this.prepareLLMPayload(message, contextInfo);
      
      console.log('Calling LLM:', this.llmConfig.url);
      
      const response = await fetch(this.llmConfig.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.llmConfig.apiKey && { 'Authorization': `Bearer ${this.llmConfig.apiKey}` }),
          // Add any other headers your LLM requires
          'User-Agent': 'IRCTC-Agent/1.0'
        },
        body: JSON.stringify(requestPayload),
        timeout: this.llmConfig.timeout
      });

      if (!response.ok) {
        throw new Error(`LLM API error: ${response.status} - ${response.statusText}`);
      }

      const data = await response.json();
      console.log('LLM Response received:', data);
      
      return data;
      
    } catch (error) {
      console.error('LLM API call failed:', error);
      throw error;
    }
  }

  prepareLLMPayload(message, contextInfo) {
    
    // For OpenAI-style APIs:
    if (this.llmConfig.url.includes('openai') || this.llmConfig.url.includes('gpt')) {
      return {
        model: this.llmConfig.model,
        messages: [
          { role: 'system', content: this.systemPrompt },
          { role: 'system', content: `Current context: ${JSON.stringify(contextInfo)}` },
          { role: 'user', content: message }
        ],
        max_tokens: this.llmConfig.maxTokens,
        temperature: 0.7
      };
    }
    
    // For Anthropic Claude-style APIs:
    if (this.llmConfig.url.includes('anthropic') || this.llmConfig.url.includes('claude')) {
      return {
        model: this.llmConfig.model,
        max_tokens: this.llmConfig.maxTokens,
        messages: [
          { role: 'user', content: `${this.systemPrompt}\n\nContext: ${JSON.stringify(contextInfo)}\n\nUser message: ${message}` }
        ]
      };
    }

    // For Google PaLM/Gemini APIs:
    if (this.llmConfig.url.includes('google') || this.llmConfig.url.includes('palm') || this.llmConfig.url.includes('gemini')) {
      return {
        model: this.llmConfig.model,
        prompt: {
          text: `${this.systemPrompt}\n\nContext: ${JSON.stringify(contextInfo)}\n\nUser: ${message}\nAssistant:`
        },
        temperature: 0.7,
        candidateCount: 1,
        maxOutputTokens: this.llmConfig.maxTokens
      };
    }

    // For Hugging Face APIs:
    if (this.llmConfig.url.includes('huggingface')) {
      return {
        inputs: `${this.systemPrompt}\n\nContext: ${JSON.stringify(contextInfo)}\n\nUser: ${message}\nAssistant:`,
        parameters: {
          max_new_tokens: this.llmConfig.maxTokens,
          temperature: 0.7,
          return_full_text: false
        }
      };
    }

    // For Local APIs (Ollama, LM Studio, etc.):
    if (this.llmConfig.url.includes('localhost') || this.llmConfig.url.includes('127.0.0.1')) {
      return {
        model: this.llmConfig.model,
        prompt: `${this.systemPrompt}\n\nContext: ${JSON.stringify(contextInfo)}\n\nUser: ${message}\nAssistant:`,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: this.llmConfig.maxTokens
        }
      };
    }

    // Generic format - customize based on your LLM
    return {
      message: message,
      context: contextInfo,
      system_prompt: this.systemPrompt,
      max_tokens: this.llmConfig.maxTokens,
      temperature: 0.7
    };
  }

  prepareContextForLLM(context, history) {
    const userContext = this.contextData.get(context.userId) || {};
    
    return {
      currentPage: context.currentPath,
      userEmail: context.userEmail,
      timestamp: context.timestamp,
      conversationLength: history.length,
      lastMessages: history.slice(-3).map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp
      })),
      systemInfo: {
        platform: 'IRCTC Booking System',
        features: ['train_search', 'booking_management', 'user_management', 'payment_cards']
      }
    };
  }

  processLLMResponse(llmResponse, context) {
    try {
      let parsedResponse;

      // Handle different LLM response formats
      if (typeof llmResponse === 'string') {
        // Try to parse JSON from string response
        const jsonMatch = llmResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResponse = JSON.parse(jsonMatch[0]);
        } else {
          // Plain text response
          parsedResponse = {
            message: llmResponse,
            action: null,
            suggestions: [],
            intent: 'GENERAL',
            confidence: 0.8
          };
        }
      } else if (llmResponse.choices && llmResponse.choices[0]) {
        // OpenAI format
        const content = llmResponse.choices[0].message?.content || llmResponse.choices[0].text;
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResponse = JSON.parse(jsonMatch[0]);
        } else {
          parsedResponse = {
            message: content,
            action: null,
            suggestions: [],
            intent: 'GENERAL',
            confidence: 0.8
          };
        }
      } else if (llmResponse.generated_text) {
        // Hugging Face format
        const jsonMatch = llmResponse.generated_text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResponse = JSON.parse(jsonMatch[0]);
        } else {
          parsedResponse = {
            message: llmResponse.generated_text,
            action: null,
            suggestions: [],
            intent: 'GENERAL',
            confidence: 0.8
          };
        }
      } else if (llmResponse.response) {
        // Ollama/Local format
        const jsonMatch = llmResponse.response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResponse = JSON.parse(jsonMatch[0]);
        } else {
          parsedResponse = {
            message: llmResponse.response,
            action: null,
            suggestions: [],
            intent: 'GENERAL',
            confidence: 0.8
          };
        }
      } else {
        // Direct JSON response
        parsedResponse = llmResponse;
      }

      // Process actions
      const actions = [];
      if (parsedResponse.action && parsedResponse.action.startsWith('NAVIGATE:')) {
        actions.push({
          type: 'NAVIGATE',
          payload: parsedResponse.action.replace('NAVIGATE:', '')
        });
      }

      return {
        message: parsedResponse.message || 'I can help you with IRCTC train bookings!',
        actions: actions,
        suggestions: parsedResponse.suggestions || [],
        intent: parsedResponse.intent || 'GENERAL',
        confidence: parsedResponse.confidence || 0.8
      };

    } catch (error) {
      console.error('Error processing LLM response:', error);
      
      // Return a safe default response
      return {
        message: "I understand you're looking for help with train bookings. I can assist with searching trains, managing bookings, user accounts, and payment cards.",
        actions: [],
        suggestions: ['Search trains', 'My bookings', 'Help', 'Manage users'],
        intent: 'GENERAL',
        confidence: 0.5
      };
    }
  }

  handleLLMFailure(message, context) {
    console.log('Using fallback local processing due to LLM failure');
    
    // Fallback to local intent analysis
    const localIntent = this.analyzeIntentLocally(message);
    
    return {
      response: this.generateFallbackResponse(localIntent, context),
      actions: localIntent.actions || [],
      intent: localIntent.type,
      confidence: 0.6, // Lower confidence for fallback
      suggestions: [
        'Search trains',
        'My bookings',
        'Manage users',
        'Payment cards'
      ]
    };
  }

  analyzeIntentLocally(message) {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('search') || lowerMessage.includes('train')) {
      return {
        type: 'SEARCH_TRAINS',
        actions: [{ type: 'NAVIGATE', payload: '/train-search' }]
      };
    }
    
    if (lowerMessage.includes('booking') || lowerMessage.includes('history')) {
      return {
        type: 'VIEW_BOOKINGS',
        actions: [{ type: 'NAVIGATE', payload: '/bookings' }]
      };
    }
    
    if (lowerMessage.includes('user') || lowerMessage.includes('passenger')) {
      return {
        type: 'MANAGE_USERS',
        actions: [{ type: 'NAVIGATE', payload: '/users' }]
      };
    }
    
    if (lowerMessage.includes('card') || lowerMessage.includes('payment')) {
      return {
        type: 'MANAGE_CARDS',
        actions: [{ type: 'NAVIGATE', payload: '/payment-cards' }]
      };
    }
    
    return { type: 'GENERAL', actions: [] };
  }

  generateFallbackResponse(intent, context) {
    const responses = {
      'SEARCH_TRAINS': "I'll help you search for trains. Taking you to the search page!",
      'VIEW_BOOKINGS': "Let me show you your booking history.",
      'MANAGE_USERS': "I'll take you to manage your passenger details.",
      'MANAGE_CARDS': "Let me help you with your payment cards.",
      'GENERAL': "I'm here to help with your IRCTC train bookings! What would you like to do?"
    };
    
    return responses[intent.type] || responses['GENERAL'];
  }

  updateUserContext(userId, newContext) {
    const existingContext = this.contextData.get(userId) || {};
    this.contextData.set(userId, {
      ...existingContext,
      ...newContext,
      lastActivity: new Date()
    });
  }

  // Utility methods
  getConversationHistory(userId, limit = 15) {
    const history = this.conversationHistory.get(userId) || [];
    return history.slice(-limit);
  }

  clearConversationHistory(userId) {
    this.conversationHistory.delete(userId);
    this.contextData.delete(userId);
  }

  getUserContext(userId) {
    return this.contextData.get(userId) || {};
  }

  // Cleanup old conversations
  cleanupOldConversations() {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    for (const [userId, context] of this.contextData.entries()) {
      if (context.lastActivity < oneHourAgo) {
        this.conversationHistory.delete(userId);
        this.contextData.delete(userId);
      }
    }
  }

  // Health check for LLM
  async checkLLMHealth() {
    try {
      const response = await fetch(this.llmConfig.url, {
        method: 'GET',
        timeout: 5000
      });
      return response.ok;
    } catch (error) {
      console.error('LLM health check failed:', error);
      return false;
    }
  }
}

module.exports = { EnhancedAIAgentService };


const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// Import the enhanced AI service
const { EnhancedAIAgentService } = require('../services/agentService');

const aiAgent = new EnhancedAIAgentService();

// Chat endpoint
router.post('/chat', protect, async (req, res) => {
  try {
    const { message, context = {} } = req.body;
    const userId = req.user.id;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Message is required and must be a string'
      });
    }

    const result = await aiAgent.processMessage(userId, message, {
      ...context,
      userId,
      userEmail: req.user.email
    });

    res.json({
      success: true,
      data: {
        response: result.response,   
        actions: result.actions || [],
        suggestions: result.suggestions || [],
        intent: result.intent,
        confidence: result.confidence
      }
    });

  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process chat message',
      error: error.message
    });
  }
});

// Get conversation history
router.get('/history', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 15;
    
    const history = aiAgent.getConversationHistory(userId, limit);
    
    res.json({
      success: true,
      data: { history }
    });

  } catch (error) {
    console.error('History endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversation history'
    });
  }
});

// Clear conversation history
router.delete('/history', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    aiAgent.clearConversationHistory(userId);
    
    res.json({
      success: true,
      message: 'Conversation history cleared'
    });

  } catch (error) {
    console.error('Clear history endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear conversation history'
    });
  }
});

// Get contextual suggestions
router.post('/suggestions', protect, async (req, res) => {
  try {
    const { currentPath, lastMessage } = req.body;
    const userId = req.user.id;

    // Generate contextual suggestions based on current page
    const suggestions = [];
    
    switch (currentPath) {
      case '/':
        suggestions.push(
          "Search for trains",
          "View my bookings", 
          "Manage passengers",
          "Check payment cards"
        );
        break;
      case '/train-search':
        suggestions.push(
          "Find trains from Delhi to Mumbai",
          "Search trains for tomorrow",
          "Show available trains"
        );
        break;
      case '/bookings':
        suggestions.push(
          "Download my ticket",
          "Cancel a booking",
          "Check booking status"
        );
        break;
      case '/users':
        suggestions.push(
          "Add new passenger",
          "Edit user details",
          "Manage passenger info"
        );
        break;
      case '/payment-cards':
        suggestions.push(
          "Add new payment card",
          "Set default card",
          "Update card details"
        );
        break;
      default:
        suggestions.push(
          "What can you help me with?",
          "Search trains",
          "View bookings"
        );
    }

    res.json({
      success: true,
      data: { suggestions }
    });

  } catch (error) {
    console.error('Suggestions endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate suggestions'
    });
  }
});

// Agent status endpoint
router.get('/status', protect, (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'active',
      capabilities: [
        'train_search',
        'booking_management', 
        'user_management',
        'payment_card_management',
        'contextual_assistance',
        'natural_language_processing'
      ],
      version: '2.0.0'
    }
  });
});

module.exports = router;
const express = require('express');
const router = express.Router();
const instagramService = require('../services/instagram');

// GET / - Webhook verification
router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const verifiedChallenge = instagramService.verifyWebhook(mode, token, challenge);
  
  if (verifiedChallenge) {
    console.log('Instagram Webhook verified');
    res.status(200).send(verifiedChallenge);
  } else {
    res.sendStatus(403);
  }
});

// POST / - Receive Instagram message (blank logic)
router.post('/', async (req, res) => {
  try {
    console.log("🔥 INSTAGRAM WEBHOOK HIT! (Blank Logic)", JSON.stringify(req.body, null, 2));
    // Acknowledge receipt quickly to Meta
    res.status(200).send('EVENT_RECEIVED');
  } catch (error) {
    console.error('Instagram Webhook error:', error);
  }
});

module.exports = router;

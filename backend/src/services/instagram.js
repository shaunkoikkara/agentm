require('dotenv').config();

const sendTextMessage = async (accountId, to, text, accessTokenParam = null) => {
  console.log(`[Instagram] Blank logic - pretending to send text to ${to}: ${text}`);
  return { success: true, message: 'Blank logic' };
};

const verifyWebhook = (mode, token, challenge) => {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN; // Fallback to same verify token for now
  if (mode === 'subscribe' && token === verifyToken) {
    return challenge;
  }
  return null;
};

module.exports = {
  sendTextMessage,
  verifyWebhook
};

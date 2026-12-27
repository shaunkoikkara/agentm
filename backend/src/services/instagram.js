require('dotenv').config();

const sendTextMessage = async (recipientId, text, accessToken) => {
  try {
    if (!accessToken) {
      console.error("[Instagram] Missing access token for sending reply.");
      return;
    }

    // Always trim the token to remove any hidden newlines or spaces
    const cleanToken = accessToken.trim();
    
    // Determine the correct Graph API endpoint based on the token type
    // Instagram-issued tokens start with 'IG', Facebook-issued Page tokens start with 'EAA'
    const baseUrl = cleanToken.startsWith('IG') 
      ? 'https://graph.instagram.com/v21.0' 
      : 'https://graph.facebook.com/v21.0';
      
    const url = `${baseUrl}/me/messages?access_token=${cleanToken}`;
    
    const payload = {
      recipient: {
        id: recipientId
      },
      message: {
        text: text
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    
    if (!response.ok) {
      console.error('[Instagram API Error]', JSON.stringify(data, null, 2));
      throw new Error(data.error?.message || 'Failed to send Instagram message');
    }

    console.log(`[Instagram] Message sent successfully to ${recipientId}`);
    return data;
  } catch (error) {
    console.error('[Instagram] Error sending message:', error);
    throw error;
  }
};

const verifyWebhook = (mode, token, challenge) => {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN; // Fallback to same verify token for now
  if (mode === 'subscribe' && token === verifyToken) {
    return challenge;
  }
  return null;
};

// Process Instagram Login OAuth Code to fetch Instagram Business Account & long-lived token
const connectInstagramAccount = async (code, redirectUri) => {
  const appId = process.env.INSTAGRAM_APP_ID || process.env.FACEBOOK_APP_ID;
  const appSecret = process.env.INSTAGRAM_APP_SECRET || process.env.FACEBOOK_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error('INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET must be configured in the backend environment');
  }

  // 1. Exchange authorization code for short-lived Instagram User Access Token
  const form = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code
  });

  const tokenRes = await fetch('https://api.instagram.com/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString()
  });
  const tokenData = await tokenRes.json();

  if (!tokenRes.ok || tokenData.error_message || !tokenData.access_token) {
    console.error('[IG OAuth] Short-lived token error:', tokenData);
    throw new Error(tokenData.error_message || 'Failed to exchange Instagram authorization code');
  }

  // 2. Exchange short-lived token for 60-day long-lived token
  const llUrl = `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(appSecret)}&access_token=${encodeURIComponent(tokenData.access_token)}`;
  const llRes = await fetch(llUrl);
  const llData = await llRes.json();

  const finalToken = llData.access_token || tokenData.access_token;

  // 3. Fetch Instagram Professional Account ID & username
  const meUrl = `https://graph.instagram.com/v21.0/me?fields=user_id,username,name&access_token=${encodeURIComponent(finalToken)}`;
  const meRes = await fetch(meUrl);
  const meData = await meRes.json();

  const instagramAccountId = String(meData.user_id || meData.id || tokenData.user_id || '');
  if (!instagramAccountId) {
    throw new Error('Could not determine Instagram Account ID from Meta');
  }

  return {
    instagram_account_id: instagramAccountId,
    instagram_access_token: finalToken,
    instagram_business_name: meData.username ? `@${meData.username}` : null
  };
};

module.exports = {
  sendTextMessage,
  verifyWebhook,
  connectInstagramAccount
};

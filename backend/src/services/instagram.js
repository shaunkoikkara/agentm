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

// Process Facebook Login OAuth Token to fetch Instagram Account
const connectInstagramAccount = async (shortLivedToken) => {
  const appId = process.env.FACEBOOK_APP_ID;
  const appSecret = process.env.FACEBOOK_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error('FACEBOOK_APP_ID and FACEBOOK_APP_SECRET must be configured in the backend .env file to process OAuth');
  }

  // 1. Exchange short-lived token for long-lived token
  const tokenUrl = `https://graph.facebook.com/v21.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${shortLivedToken}`;
  const tokenRes = await fetch(tokenUrl);
  const tokenData = await tokenRes.json();
  
  if (tokenData.error) {
    console.error('[IG OAuth] Error fetching long-lived token:', tokenData.error);
    throw new Error('Failed to exchange Facebook token. Please check App ID and Secret.');
  }
  
  const longLivedToken = tokenData.access_token;

  // 2. Fetch all Pages connected to this user
  const pagesUrl = `https://graph.facebook.com/v21.0/me/accounts?access_token=${longLivedToken}`;
  const pagesRes = await fetch(pagesUrl);
  const pagesData = await pagesRes.json();
  
  if (pagesData.error || !pagesData.data || pagesData.data.length === 0) {
    console.error('[IG OAuth] Error fetching Facebook Pages:', pagesData.error || 'No pages found');
    throw new Error('No Facebook Pages found. You must have a Facebook Page linked to your Instagram Business account.');
  }

  // 3. Find the first page with an attached Instagram Business Account
  let instagramAccountId = null;
  let pageAccessToken = null;

  for (const page of pagesData.data) {
    const pageId = page.id;
    // Request instagram_business_account using the Page's specific access token
    const igUrl = `https://graph.facebook.com/v21.0/${pageId}?fields=instagram_business_account&access_token=${page.access_token}`;
    const igRes = await fetch(igUrl);
    const igData = await igRes.json();
    
    if (igData.instagram_business_account) {
      instagramAccountId = igData.instagram_business_account.id;
      pageAccessToken = page.access_token; // The Page Access Token is used to send IG messages
      break;
    }
  }

  if (!instagramAccountId || !pageAccessToken) {
    throw new Error('No Instagram Professional Account found. Please make sure your Instagram account is converted to Professional and connected to your Facebook Page.');
  }

  return {
    instagram_account_id: instagramAccountId,
    instagram_access_token: pageAccessToken
  };
};

module.exports = {
  sendTextMessage,
  verifyWebhook,
  connectInstagramAccount
};

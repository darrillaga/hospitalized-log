# WhatsApp Integration Guide

## Overview

This app integrates with WhatsApp using the Meta WhatsApp Cloud API to:

1. **Receive messages** (Free tier): Family members send messages to create notes
2. **Send notifications** (Premium tier): App sends alerts for scheduled medical rounds

## Prerequisites

- Meta Business Account
- Facebook Developer Account
- WhatsApp Business Phone Number
- HTTPS-enabled webhook URL (provided by Vercel deployment)

## Setup Steps

### 1. Create Meta App

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Click **"My Apps"** → **"Create App"**
3. Select **"Business"** as app type
4. Fill in app details:
   - **App Name**: "Hospital Care Coordinator" (or your choice)
   - **App Contact Email**: Your email
   - **Business Account**: Select or create one
5. Click **"Create App"**

### 2. Add WhatsApp Product

1. In your app dashboard, find **"WhatsApp"** in the products list
2. Click **"Set up"**
3. Select or create a **WhatsApp Business Account**
4. You'll be taken to the WhatsApp setup page

### 3. Get Test Phone Number

Meta provides a test phone number for development:

1. In WhatsApp setup, you'll see a **Test Phone Number**
2. Note the **Phone Number ID** (you'll need this)
3. Click **"Send message"** to verify it works
4. Add your personal WhatsApp number as a recipient to test

### 4. Configure Webhook

#### 4.1 Generate Verify Token

Generate a random string for webhook verification:

```bash
# Generate a secure token
openssl rand -base64 32
```

Save this as `WHATSAPP_VERIFY_TOKEN` in your `.env.local` file.

#### 4.2 Deploy Your App

Before configuring the webhook, deploy your app to Vercel:

```bash
# Commit your code
git add .
git commit -m "feat: add WhatsApp webhook endpoint"
git push origin main

# Deploy to Vercel (auto-deploys from main branch)
```

Your webhook URL will be: `https://your-app.vercel.app/api/webhooks/whatsapp`

#### 4.3 Configure Webhook in Meta

1. In WhatsApp setup, scroll to **"Configuration"**
2. Click **"Edit"** next to **"Webhook"**
3. Enter your webhook details:
   - **Callback URL**: `https://your-app.vercel.app/api/webhooks/whatsapp`
   - **Verify Token**: The token you generated in step 4.1
4. Click **"Verify and Save"**

If verification fails, check:

- Your app is deployed and accessible
- `WHATSAPP_VERIFY_TOKEN` matches in both places
- The webhook endpoint is correctly implemented

#### 4.4 Subscribe to Webhook Fields

1. After verifying, click **"Manage"**
2. Subscribe to these fields:
   - ✅ **messages** (required for receiving messages)
3. Click **"Save"**

### 5. Get Access Token

#### 5.1 Temporary Access Token (Development)

1. In WhatsApp setup, find **"Temporary Access Token"**
2. Copy the token
3. **Note**: This token expires in 24 hours and is only for testing

Add to `.env.local`:

```bash
WHATSAPP_ACCESS_TOKEN="your_temporary_token"
```

#### 5.2 Permanent Access Token (Production)

To get a permanent token:

1. Create a **System User** in Meta Business Settings:
   - Go to [Meta Business Settings](https://business.facebook.com/settings/)
   - Click **"Users"** → **"System Users"**
   - Click **"Add"**
   - Name: "Hospital Care API"
   - Role: **Admin**
2. Generate token:
   - Click on the system user
   - Click **"Generate New Token"**
   - Select your app
   - Permissions: `whatsapp_business_messaging`, `whatsapp_business_management`
   - Duration: **Never expire** (or 60 days, your choice)
   - Click **"Generate Token"**
   - **Copy immediately** (shown only once)
3. Add to Vercel environment variables:
   ```bash
   WHATSAPP_ACCESS_TOKEN="your_permanent_token"
   ```

### 6. Get Phone Number ID

1. In WhatsApp setup, find **"Phone Number ID"** under your test number
2. Copy the numeric ID
3. Add to `.env.local`:
   ```bash
   WHATSAPP_PHONE_NUMBER_ID="123456789012345"
   ```

### 7. Add Recipient Numbers

For testing, you need to add recipient phone numbers:

1. In WhatsApp setup, find **"To"** field
2. Click **"Manage phone number list"**
3. Add family members' phone numbers:
   - **Format**: Include country code without `+` (e.g., `34612345678` for Spain)
   - **Verify**: Each number will receive a code via WhatsApp
4. They'll need to reply with the code to verify

**Note**: This limit is removed once your app is approved for production.

### 8. Environment Variables

Add these to your `.env.local` (development) and Vercel (production):

```bash
# WhatsApp Configuration
WHATSAPP_ACCESS_TOKEN="your_access_token_here"
WHATSAPP_PHONE_NUMBER_ID="123456789012345"
WHATSAPP_VERIFY_TOKEN="your_verify_token_here"
```

## Testing

### Test Incoming Messages (Free Tier)

1. Send a WhatsApp message to your test number:
   ```
   Paciente comió bien al mediodía
   ```
2. Check your app:
   - Go to Notes page
   - You should see a new note with the message content
3. Check database:

   ```bash
   npx prisma studio
   ```

   - Open `Note` and `WhatsAppMessage` tables
   - Verify the record was created

### Test Outgoing Notifications (Premium Tier)

1. Enable premium features for testing:
   ```bash
   # Use Prisma Studio or API
   # Set isPremium = true for your patient
   ```
2. Schedule a medical round for 1 hour from now
3. The app will send a WhatsApp notification to all family members
4. Verify you receive the message

Alternatively, test via API:

```bash
curl -X POST https://your-app.vercel.app/api/notifications/send \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=your_session_token" \
  -d '{
    "recipients": ["34612345678"],
    "message": "Ronda médica programada: Dr. García a las 15:00"
  }'
```

## Production Deployment

### 1. Request Production Access

Once tested, submit your app for review:

1. Go to **App Review** in Meta App Dashboard
2. Request these permissions:
   - `whatsapp_business_messaging`
   - `whatsapp_business_management`
3. Provide:
   - **App description**: What your app does
   - **Use case**: Family care coordination for hospitalized patients
   - **Privacy Policy URL**: Your privacy policy
   - **Terms of Service URL**: Your terms
4. Submit for review (takes 1-2 weeks)

### 2. Verify Business

Meta requires business verification for production:

1. Go to **Meta Business Verification**
2. Submit business documents
3. Wait for approval

### 3. Add Production Phone Number

You can use your own WhatsApp Business number:

1. In WhatsApp setup, click **"Add Phone Number"**
2. Choose:
   - **Option A**: Get a new number from Meta (paid)
   - **Option B**: Use existing WhatsApp Business number (migrate)
3. Follow the verification process
4. Update `WHATSAPP_PHONE_NUMBER_ID` in Vercel environment variables

### 4. Remove Recipient Limits

Once approved, you can send messages to any WhatsApp number without pre-registration.

## Message Templates (Premium)

For production, Meta requires message templates for outbound messages:

### 1. Create Template

1. In WhatsApp setup, go to **"Message Templates"**
2. Click **"Create Template"**
3. Template details:
   - **Name**: `medical_round_notification`
   - **Category**: **Utility** (transactional)
   - **Language**: **Spanish**
   - **Body**:

     ```
     Hola {{1}},

     Recordatorio: Ronda médica programada
     Doctor: {{2}}
     Hora: {{3}}

     App: Hospital Care Coordinator
     ```

4. Submit for approval

### 2. Use Template in Code

Update `/lib/whatsapp.ts` to use template:

```typescript
async function sendNotification(to: string, doctorName: string, time: string) {
  const response = await fetch(`https://graph.facebook.com/v18.0/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: to,
      type: "template",
      template: {
        name: "medical_round_notification",
        language: { code: "es" },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: "Familia" },
              { type: "text", text: doctorName },
              { type: "text", text: time },
            ],
          },
        ],
      },
    }),
  });

  return response.json();
}
```

## Troubleshooting

### Webhook Not Receiving Messages

1. **Check webhook subscription**:
   - In Meta app, verify "messages" is subscribed
2. **Check webhook logs**:
   - In Vercel dashboard, check function logs for `/api/webhooks/whatsapp`
3. **Test webhook manually**:
   ```bash
   curl -X POST https://your-app.vercel.app/api/webhooks/whatsapp \
     -H "Content-Type: application/json" \
     -d @test-webhook-payload.json
   ```
4. **Verify webhook signature** (if implemented):
   - Check `X-Hub-Signature-256` header validation

### Messages Not Sending

1. **Check access token**:
   - Verify token hasn't expired
   - Regenerate if needed
2. **Check phone number ID**:
   - Verify correct Phone Number ID in env vars
3. **Check recipient number**:
   - Must be in E.164 format without `+`
   - Must be verified (for test numbers)
4. **Check rate limits**:
   - Meta has rate limits for messages
   - Free tier: 1000 messages/day
   - Paid tier: Higher limits
5. **Check logs**:
   ```bash
   # In Vercel dashboard, check function logs
   # Or add console.log in /lib/whatsapp.ts
   ```

### "Message Not Sent" Error

Common errors:

| Error Code  | Description                   | Solution                                   |
| ----------- | ----------------------------- | ------------------------------------------ |
| `(#131030)` | Recipient not on allow list   | Add recipient in Meta dashboard            |
| `(#131047)` | Message template not approved | Use approved template or wait for approval |
| `(#131051)` | Invalid phone number format   | Use E.164 format without `+`               |
| `(#190)`    | Invalid access token          | Regenerate access token                    |

## Costs

### Development (Free)

- Test phone number: **Free**
- Incoming messages: **Free**
- Outgoing messages (test): **Free** (up to 1000/day)

### Production

Meta charges per conversation:

- **User-initiated** (incoming messages): Free for first 1000/month, then ~€0.005/message
- **Business-initiated** (notifications): ~€0.01-0.05/conversation (varies by country)

**Conversation window**: 24 hours from last message

**Example costs** (for 1 family with 5 members):

- Incoming messages (creating notes): **Free** (under 1000/month)
- Outgoing notifications (2/day): ~€3/month

## Security Best Practices

1. **Verify webhook signature**:

   ```typescript
   import crypto from "crypto";

   function verifySignature(payload: string, signature: string): boolean {
     const hash = crypto
       .createHmac("sha256", process.env.WHATSAPP_APP_SECRET!)
       .update(payload)
       .digest("hex");
     return `sha256=${hash}` === signature;
   }
   ```

2. **Rotate access tokens** regularly (every 60 days)

3. **Use environment variables** for all secrets (never commit)

4. **Rate limit** your webhook endpoint

5. **Validate incoming messages** before processing

## Resources

- [Meta WhatsApp Cloud API Documentation](https://developers.facebook.com/docs/whatsapp/cloud-api/)
- [WhatsApp Business Platform Overview](https://developers.facebook.com/docs/whatsapp/overview)
- [Message Templates Guide](https://developers.facebook.com/docs/whatsapp/message-templates)
- [Webhook Setup Guide](https://developers.facebook.com/docs/whatsapp/cloud-api/guides/set-up-webhooks)
- [Error Codes Reference](https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes)

## Support

If you encounter issues:

1. Check [WhatsApp Cloud API Documentation](https://developers.facebook.com/docs/whatsapp/cloud-api/)
2. Visit [Meta Developer Community](https://developers.facebook.com/community/)
3. Open an issue in this repository

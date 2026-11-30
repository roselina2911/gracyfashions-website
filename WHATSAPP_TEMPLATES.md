# WhatsApp setup

Everything WhatsApp-related is switched on by environment variables (Netlify → Site configuration →
Environment variables, and `.env.local` for local testing). Anything left empty is simply skipped.

## 1. Message templates to create in Meta

Meta Business Manager → WhatsApp Manager → **Message templates** → Create. Use language **English**
(if you choose a different language, set `WHATSAPP_TPL_LANG`, e.g. `en_US`). Keep the variables
(`{{1}}`, `{{2}}` …) **in exactly this order** – the website fills them in that order. You can change the
wording around them.

After Meta approves a template, put its name in the matching variable.

| Variable | Category | Body text to submit |
|---|---|---|
| `WHATSAPP_TPL_OTP` | **Authentication** | Use Meta's built-in authentication template with a **Copy code** button. (Meta writes the body: "{{1}} is your verification code.") |
| `WHATSAPP_TPL_ORDER_CONFIRMED` | Utility | Hi {{1}}, thank you for shopping with GracyFashions! 🌸 Your order {{2}} for {{3}} is confirmed. Track it here: {{4}} |
| `WHATSAPP_TPL_ORDER_SHIPPED` | Utility | Hi {{1}}, good news! Your order {{2}} has been shipped via {{3}} (tracking no. {{4}}). Track it here: {{5}} |
| `WHATSAPP_TPL_ORDER_DELIVERED` | Utility | Hi {{1}}, your order {{2}} has been delivered. We hope you love it! Share a photo review: {{3}} |
| `WHATSAPP_TPL_CART_REMINDER` | Marketing | Hi {{1}}, you left {{2}} in your cart 🛍️ Your saree is waiting – complete your order here: {{3}} |
| `WHATSAPP_TPL_BROWSE_REMINDER` | Marketing | Hi {{1}}, still thinking about {{2}}? It's selling fast – have another look: {{3}} |
| `WHATSAPP_TPL_BACK_IN_STOCK` | Utility | Hi {{1}}, {{2}} is back in stock! Grab it before it's gone: {{3}} |
| `WHATSAPP_TPL_PRICE_DROP` | Marketing | Hi {{1}}, the price of {{2}} from your wishlist just dropped to {{3}}! 🎉 Shop now: {{4}} |
| `WHATSAPP_TPL_OFFER` | Marketing | Hi {{1}}, our {{2}} is live! {{3}}. Hurry, ends {{4}}. Shop now: {{5}} |

Every marketing template needs a footer like "Reply STOP to unsubscribe" – the website handles STOP/START
replies automatically.

The existing admin "new order" alert (`WHATSAPP_TEMPLATE_NAME`) is unchanged.

## 2. The product agent (photos → website)

1. In Meta App Dashboard → WhatsApp → **Configuration** → Webhook:
   - Callback URL: `https://<your-domain>/api/whatsapp/webhook`
   - Verify token: any long random text – put the same text in `WHATSAPP_VERIFY_TOKEN`
   - Subscribe to the **messages** field.
2. App Dashboard → Settings → Basic → **App secret** → put it in `WHATSAPP_APP_SECRET`
   (required in production – messages without a valid signature are rejected).
3. `WHATSAPP_AGENT_NUMBERS` = the admin phone numbers allowed to add products, comma separated,
   e.g. `919876543210,919812345678`. If empty, `WHATSAPP_ADMIN_NUMBER` is used.
4. Send **HELP** to your business number from an admin phone to see all commands.

Note: a number connected to the Cloud API can't also be used in the normal WhatsApp Business app
(unless Meta "coexistence" is enabled on your account). Customers who message the number get an
automatic reply with the shop link; set `WHATSAPP_SUPPORT_TEXT` to add e.g. "For help call 98xxxxxxx".

## 3. Automatic follow-ups (hourly)

`netlify/functions/followups.mts` is a Netlify Scheduled Function (free) that runs every hour and calls
`/api/cron/followups`. Set `CRON_SECRET` to a long random text in Netlify's environment variables.
Each run works for about 8 seconds (Netlify free-plan limit) and the next run continues where it stopped.

You can also press **Run follow-ups now** in Admin → WhatsApp.

## 4. Other variables

- `NEXT_PUBLIC_SITE_URL` – your live address, e.g. `https://gracyfashions.in` (used in WhatsApp links
  and link previews).

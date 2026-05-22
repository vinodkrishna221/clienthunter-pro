# Outbound Agent

*Context*: Sends personalized messages (with optional preview URL) to prospects via Email (Mailgun/Gmail) or WhatsApp (Meta Cloud API).

*Key responsibilities*:
- Pull leads with `status='ready_to_send'` from Supabase (set by preview agent).
- Construct final message: AI-generated `message` + preview URL (if `preview_url` or `html_template` exists).
- Choose channel based on available contact info: email (prefer Mailgun, fallback Gmail) or WhatsApp (Meta Cloud API).
- **Respect rate limits**: 30-60 second delay between sends to avoid WhatsApp/email bans.
- Update lead `status` to `sent` and set `sent_date` timestamp on success.
- On failure: set `status='failed'`, log error, continue to next lead (fail-isolated).
- Use a secondary phone number for WhatsApp automation — never risk the main business number.

*Isolation*: No knowledge of scraping, AI scoring, or template generation. Only consumes `message`, `preview_url`, `name`, `phone` from Supabase.

*State machine*:
```
ready_to_send → sent (success)
              → failed (error, with error logged)
```

*Files in this agent*:
| File | Purpose |
|------|---------|
| `types.ts` | Channel config, message payload interfaces |
| `email.ts` | Mailgun/Gmail sending logic with retry |
| `whatsapp.ts` | Meta WhatsApp Cloud API sending logic |
| `index.ts` | Main logic: fetch → construct message → send → update status |

*Environment variables*:
- `MAILGUN_API_KEY` + `MAILGUN_DOMAIN` (email sending)
- `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_ID` (WhatsApp sending)
- `OUTBOUND_DELAY_MS` (default 30000, delay between sends)

# Phase 9: Manual WhatsApp Order Messaging

Phase 9 uses no n8n workflows, WhatsApp provider APIs, webhooks, Edge Function relays, or external credentials.

## Order Confirmation

1. Open `/admin/orders` and filter by `New / Awaiting confirmation`.
2. Open an order awaiting confirmation.
3. Confirm the order or reject/cancel it with a reason.
4. The existing status update mechanism records one status-history row and an admin activity log entry.

## Manual Customer Messages

The order detail page provides editable templates for:

- Order confirmation
- Cash-on-delivery or bank-transfer payment instructions
- Design approval
- Printing in progress
- Dispatch
- Delivery
- Cancellation

Bank details come from live public site settings. The page never claims a message was sent or delivered.

## Copy and WhatsApp

- Copy message uses the Clipboard API with a textarea fallback.
- Open in WhatsApp creates a URL-encoded `https://wa.me/<number>?text=<message>` link.
- Pakistani numbers are normalized from `03XXXXXXXXX`, `+92`, `92`, and separated forms.
- Invalid numbers disable the WhatsApp button.

## Admin Message Log

Mark as messaged records:

- Order ID
- Template type
- Message snapshot
- Admin profile ID
- Timestamp

This is an admin-recorded action only, not provider-confirmed delivery.

ALTER TABLE guest_responses ADD COLUMN telegram_retry_at integer;
--> statement-breakpoint
CREATE INDEX guest_responses_telegram_pending ON guest_responses (telegram_retry_at) WHERE telegram_retry_at IS NOT NULL;

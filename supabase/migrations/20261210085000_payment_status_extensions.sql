-- Extend the payment status enum in its own migration so the new values
-- are committed before the dues schema migration references them.
alter type public.payment_status add value if not exists 'rejected';
alter type public.payment_status add value if not exists 'cancelled';

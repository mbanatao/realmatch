-- Waitlist / early-interest capture.
-- Apply only after 0001–0006.
--
-- Purpose: during preview and pilot the site cannot yet take applications, so
-- interested visitors would otherwise be lost. This table captures a name and
-- email so they can be notified when applications open. Unlike analytics, the
-- real email is stored deliberately — it is consented launch-notification
-- contact data, and that is the whole point of the list.
--
-- Security: writes happen server-side through the service role only. RLS is
-- enabled with no client policies (default-deny), exactly like
-- application_submission_attempts — no anon or authenticated role can read or
-- write this table.

create table if not exists waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  looking_for text,
  marketing_consent boolean not null default false,
  consent_version text not null,
  source text not null default 'site',
  created_at timestamptz not null default now()
);

-- One signup per email address, case-insensitive. A repeat submit is treated
-- by the application as an idempotent success, never as an error.
create unique index if not exists waitlist_signups_email_unique
  on waitlist_signups (lower(email));

create index if not exists waitlist_signups_created_idx
  on waitlist_signups (created_at desc);

alter table waitlist_signups enable row level security;

comment on table waitlist_signups is
  'Early-interest capture during preview/pilot. Server-only writes via the service role; RLS is default-deny with no client policies. Email is consented launch-notification contact, not analytics.';

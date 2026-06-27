-- Drop old table if migrating from speech-to-text
-- drop table if exists transcriptions;

create table if not exists spins (
  id         bigint generated always as identity primary key,
  reels      text        not null,          -- e.g. "🍒,🍒,🍒"
  bet        int         not null,
  winnings   int         not null default 0,
  net        int         not null default 0, -- winnings - bet
  created_at timestamptz not null default now()
);

CREATE TABLE links (
  code TEXT PRIMARY KEY,
  long_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  click_count BIGINT NOT NULL DEFAULT 0
);

-- A separate event log (not just the counter on `links`) so click analytics
-- can answer "when" and "how many recently", not just a running total.
CREATE TABLE click_events (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL REFERENCES links(code) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  referrer TEXT
);

CREATE INDEX click_events_code_clicked_at_idx ON click_events (code, clicked_at DESC);

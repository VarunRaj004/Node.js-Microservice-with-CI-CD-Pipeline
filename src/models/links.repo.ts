import { getPool } from "../db/pool.js";

export interface Link {
  code: string;
  longUrl: string;
  createdAt: string;
  expiresAt: string | null;
  clickCount: number;
}

interface LinkRow {
  code: string;
  long_url: string;
  created_at: string;
  expires_at: string | null;
  click_count: string;
}

function toLink(row: LinkRow): Link {
  return {
    code: row.code,
    longUrl: row.long_url,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    clickCount: Number(row.click_count),
  };
}

export class DuplicateCodeError extends Error {}

export async function createLink(params: { code: string; longUrl: string; expiresAt?: Date }): Promise<Link> {
  try {
    const { rows } = await getPool().query<LinkRow>(
      `INSERT INTO links (code, long_url, expires_at) VALUES ($1, $2, $3) RETURNING *`,
      [params.code, params.longUrl, params.expiresAt ?? null]
    );
    return toLink(rows[0]);
  } catch (err) {
    if (err instanceof Error && "code" in err && (err as { code: string }).code === "23505") {
      throw new DuplicateCodeError(`Code already in use: ${params.code}`);
    }
    throw err;
  }
}

export async function findLinkByCode(code: string): Promise<Link | null> {
  const { rows } = await getPool().query<LinkRow>(`SELECT * FROM links WHERE code = $1`, [code]);
  return rows[0] ? toLink(rows[0]) : null;
}

export function isExpired(link: Link): boolean {
  return link.expiresAt !== null && new Date(link.expiresAt).getTime() <= Date.now();
}

// A single round trip, not two: UPDATE ... RETURNING feeds the new count
// straight into the click_events insert, so a redirect never pays for a
// read-then-write.
export async function recordClick(code: string, referrer: string | null): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(`UPDATE links SET click_count = click_count + 1 WHERE code = $1`, [code]);
    await client.query(`INSERT INTO click_events (code, referrer) VALUES ($1, $2)`, [code, referrer]);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export interface ClickEvent {
  clickedAt: string;
  referrer: string | null;
}

export async function getRecentClicks(code: string, limit: number): Promise<ClickEvent[]> {
  const { rows } = await getPool().query<{ clicked_at: string; referrer: string | null }>(
    `SELECT clicked_at, referrer FROM click_events WHERE code = $1 ORDER BY clicked_at DESC LIMIT $2`,
    [code, limit]
  );
  return rows.map((r) => ({ clickedAt: r.clicked_at, referrer: r.referrer }));
}

export async function deleteLink(code: string): Promise<boolean> {
  const { rowCount } = await getPool().query(`DELETE FROM links WHERE code = $1`, [code]);
  return (rowCount ?? 0) > 0;
}

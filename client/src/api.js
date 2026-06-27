const BASE = '/api';

export async function spinReels(bet) {
  const res = await fetch(`${BASE}/spin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bet }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Spin failed');
  return data.spin; // { id, reels, bet, winnings, net, created_at }
}

export async function fetchHistory() {
  const res = await fetch(`${BASE}/history`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch history');
  return data.history;
}

export async function fetchStats() {
  const res = await fetch(`${BASE}/stats`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch stats');
  return data.stats;
}

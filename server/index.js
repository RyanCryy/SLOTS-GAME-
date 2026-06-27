require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const path     = require('path');
const fs       = require('fs');
const initSqlJs = require('sql.js');

const app  = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, 'slots.db');

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: ['http://localhost:3000', 'http://127.0.0.1:3000'] }));
app.use(express.json());

// ── Slot logic ────────────────────────────────────────────────────────────────
const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣'];
const WEIGHTS  = [30,   20,   15,   12,   10,   8,    5];
const PAYOUTS  = { '🍒': 2, '🍋': 3, '🍊': 4, '🍇': 5, '⭐': 10, '💎': 20, '7️⃣': 50 };

function weightedRandom() {
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SYMBOLS.length; i++) {
    r -= WEIGHTS[i];
    if (r <= 0) return SYMBOLS[i];
  }
  return SYMBOLS[SYMBOLS.length - 1];
}

function rollReels() {
  return [weightedRandom(), weightedRandom(), weightedRandom()];
}

function calcWinnings(reels, bet) {
  const [a, b, c] = reels;
  if (a === b && b === c) return bet * PAYOUTS[a];
  if (a === b || b === c || a === c) return Math.floor(bet * 0.5);
  return 0;
}

// ── DB helpers ────────────────────────────────────────────────────────────────
function saveDb(db) {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// ── Boot: init SQL.js then start server ───────────────────────────────────────
initSqlJs().then((SQL) => {
  // Load existing DB file or create fresh
  let db;
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS spins (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      reels      TEXT    NOT NULL,
      bet        INTEGER NOT NULL,
      winnings   INTEGER NOT NULL DEFAULT 0,
      net        INTEGER NOT NULL DEFAULT 0,
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);
  saveDb(db);

  // ── Routes ──────────────────────────────────────────────────────────────────

  app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

  app.post('/api/spin', (req, res) => {
    const bet = parseInt(req.body?.bet, 10);
    if (!bet || bet < 1 || bet > 1000) {
      return res.status(400).json({ error: 'Bet must be between 1 and 1000' });
    }

    const reels    = rollReels();
    const winnings = calcWinnings(reels, bet);
    const net      = winnings - bet;
    const reelStr  = reels.join(',');

    db.run(
      'INSERT INTO spins (reels, bet, winnings, net) VALUES (?, ?, ?, ?)',
      [reelStr, bet, winnings, net]
    );
    saveDb(db);

    // Get the last inserted id
    const idStmt = db.prepare('SELECT last_insert_rowid() AS id');
    idStmt.step();
    const { id } = idStmt.getAsObject();
    idStmt.free();

    res.json({
      spin: {
        id,
        reels:      reelStr,
        bet,
        winnings,
        net,
        created_at: new Date().toISOString(),
      },
    });
  });

  app.get('/api/history', (_, res) => {
    const stmt = db.prepare('SELECT * FROM spins ORDER BY id DESC LIMIT 20');
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    res.json({ history: rows });
  });

  app.get('/api/stats', (_, res) => {
    const stmt = db.prepare(`
      SELECT
        COUNT(*)      AS totalSpins,
        SUM(bet)      AS totalBet,
        SUM(winnings) AS totalWon,
        SUM(net)      AS totalNet,
        MAX(winnings) AS biggestWin
      FROM spins
    `);
    stmt.step();
    const row = stmt.getAsObject();
    stmt.free();

    res.json({
      stats: {
        totalSpins: row.totalSpins ?? 0,
        totalBet:   row.totalBet   ?? 0,
        totalWon:   row.totalWon   ?? 0,
        totalNet:   row.totalNet   ?? 0,
        biggestWin: row.biggestWin ?? 0,
      },
    });
  });

  app.listen(PORT, () => {
    console.log(`🎰  Server running on http://localhost:${PORT}`);
    console.log(`💾  Database: ${DB_PATH}`);
  });

}).catch((err) => {
  console.error('Failed to initialise SQL.js:', err);
  process.exit(1);
});

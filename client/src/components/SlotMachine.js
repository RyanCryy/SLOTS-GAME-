import React, { useState, useCallback, useRef } from 'react';
import Reel from './Reel';
import styles from './SlotMachine.module.css';
import { spinReels } from '../api';

const DECEL_MS   = 1800; // must match Reel.js DURATION — time for one reel to decel+stop
const FREE_SPIN  = 2000; // how long all reels spin freely before reel 0 starts stopping
// Each reel starts stopping only after the previous one has FULLY stopped
const STOP_AT    = [
  FREE_SPIN,                       // reel 0 starts stopping at 2000ms
  FREE_SPIN + DECEL_MS,            // reel 1 starts after reel 0 finishes
  FREE_SPIN + DECEL_MS * 2,        // reel 2 starts after reel 1 finishes
];
const RESOLVE_AT = STOP_AT[2] + DECEL_MS + 300; // after reel 2 fully settles

const DEFAULT_SYMS = ['🎰', '🎰', '🎰'];

const LOSS_MSGS = [
  'Aww, so close! 😬',
  'Not this time… 🙈',
  'Almost! Try again 🎰',
  'Keep going! 🍀',
  'One more spin! 💪',
];

export default function SlotMachine({ balance, setBalance, onResult }) {
  // Each reel has its own phase: 'idle' | 'spinning' | 'stopping' | 'done'
  const [phases, setPhases]     = useState(['idle', 'idle', 'idle']);
  const [symbols, setSymbols]   = useState(DEFAULT_SYMS);
  const [winReels, setWinReels] = useState([false, false, false]);
  const [bet, setBet]           = useState(10);
  const [win, setWin]           = useState(null);
  const [loss, setLoss]         = useState(null);
  const [error, setError]       = useState('');
  const timersRef               = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const isSpinning = phases.some(p => p === 'spinning' || p === 'stopping');

  const handleSpin = useCallback(async () => {
    if (isSpinning) return;
    if (balance < bet) { setError('Not enough coins!'); return; }

    clearTimers();
    setError('');
    setWin(null);
    setLoss(null);
    setWinReels([false, false, false]);
    setBalance(b => b - bet);

    // All 3 reels start spinning immediately
    setPhases(['spinning', 'spinning', 'spinning']);

    try {
      const result     = await spinReels(bet);
      const finalSyms  = result.reels.split(',');

      // Push final symbols so each reel knows where to land
      setSymbols(finalSyms);

      // Schedule each reel to start stopping at its own time
      STOP_AT.forEach((delay, i) => {
        const t = setTimeout(() => {
          setPhases(prev => {
            const next = [...prev];
            next[i] = 'stopping';
            return next;
          });
        }, delay);
        timersRef.current.push(t);
      });

      // Resolve win/loss after everything has settled
      const resolveT = setTimeout(() => {
        setPhases(['done', 'done', 'done']);

        if (result.winnings > 0) {
          const [a, b2, c] = finalSyms;
          const isJackpot  = a === b2 && b2 === c;
          setWinReels(
            isJackpot
              ? [true, true, true]
              : [a === b2 || a === c, a === b2 || b2 === c, b2 === c || a === c]
          );
          setBalance(b => b + result.winnings);
          setWin({
            amount: result.winnings,
            label:  isJackpot
              ? (result.winnings >= bet * 20 ? '🏆 JACKPOT!' : '🎉 BIG WIN!')
              : '🎊 Congratulations!',
            type: isJackpot ? 'jackpot' : 'win',
          });
        } else {
          setLoss(LOSS_MSGS[Math.floor(Math.random() * LOSS_MSGS.length)]);
        }

        onResult(result);
      }, RESOLVE_AT);

      timersRef.current.push(resolveT);

    } catch (err) {
      clearTimers();
      setPhases(['done', 'done', 'done']);
      setBalance(b => b + bet);
      setError(err.message);
    }
  }, [isSpinning, balance, bet, setBalance, onResult]);

  const adjustBet = (delta) => setBet(b => Math.min(1000, Math.max(1, b + delta)));

  return (
    <div className={styles.machine}>
      <div className={styles.marquee}>🎰 LUCKY SLOTS 🎰</div>

      <div className={styles.reelRow}>
        {symbols.map((sym, i) => (
          <Reel
            key={i}
            symbol={sym}
            phase={phases[i]}
            winner={winReels[i]}
          />
        ))}
      </div>

      {/* Result banner */}
      <div className={styles.bannerArea}>
        {win && (
          <div className={`${styles.banner} ${styles.winBanner} ${win.type === 'jackpot' ? styles.jackpot : ''}`}>
            <span className={styles.bannerLabel}>{win.label}</span>
            <span className={styles.bannerAmount}>+{win.amount} 🪙</span>
          </div>
        )}
        {loss && !win && (
          <div className={`${styles.banner} ${styles.lossBanner}`}>
            <span className={styles.bannerLabel}>{loss}</span>
          </div>
        )}
      </div>

      {/* Bet controls */}
      <div className={styles.betRow}>
        <button className={styles.betBtn} onClick={() => adjustBet(-10)} disabled={isSpinning}>−10</button>
        <button className={styles.betBtn} onClick={() => adjustBet(-1)}  disabled={isSpinning}>−1</button>
        <span className={styles.betDisplay}>Bet: <strong>{bet}</strong> 🪙</span>
        <button className={styles.betBtn} onClick={() => adjustBet(1)}   disabled={isSpinning}>+1</button>
        <button className={styles.betBtn} onClick={() => adjustBet(10)}  disabled={isSpinning}>+10</button>
      </div>

      <button
        className={`${styles.spinBtn} ${isSpinning ? styles.spinning : ''}`}
        onClick={handleSpin}
        disabled={isSpinning || balance < bet}
      >
        {isSpinning ? (
          <span className={styles.spinningText}>
            <span className={styles.dot} />
            <span className={styles.dot} />
            <span className={styles.dot} />
          </span>
        ) : '🎰  SPIN'}
      </button>

      {error && <p className={styles.error}>{error}</p>}

      <details className={styles.paytable}>
        <summary>Paytable</summary>
        <table>
          <thead><tr><th>Symbol</th><th>3× pays</th></tr></thead>
          <tbody>
            {[['🍒',2],['🍋',3],['🍊',4],['🍇',5],['⭐',10],['💎',20],['7️⃣',50]].map(([s, m]) => (
              <tr key={s}><td>{s}</td><td>{m}× bet</td></tr>
            ))}
          </tbody>
        </table>
        <p className={styles.partialNote}>Any 2 matching = win!</p>
      </details>
    </div>
  );
}

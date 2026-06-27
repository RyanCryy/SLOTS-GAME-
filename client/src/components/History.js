import React from 'react';
import styles from './History.module.css';

export default function History({ history }) {
  const wins = history.filter(s => s.winnings > 0);

  if (!wins.length) return <p className={styles.empty}>No wins yet — keep spinning!</p>;

  return (
    <ul className={styles.list}>
      {wins.map((spin) => {
        const reels = spin.reels.replace(/,/g, '  ');
        const isJackpot = spin.winnings >= spin.bet * 10;
        return (
          <li key={spin.id} className={`${styles.item} ${isJackpot ? styles.jackpot : ''}`}>
            <span className={styles.reels}>{reels}</span>
            <span className={styles.detail}>Bet {spin.bet} 🪙</span>
            <span className={styles.won}>+{spin.winnings} 🪙</span>
            {isJackpot && <span className={styles.jackpotBadge}>JACKPOT</span>}
          </li>
        );
      })}
    </ul>
  );
}

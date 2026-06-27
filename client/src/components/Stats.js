import React from 'react';
import styles from './Stats.module.css';

export default function Stats({ stats }) {
  if (!stats) return null;

  const items = [
    { label: 'Total spins', value: stats.totalSpins },
    { label: 'Total bet',   value: `${stats.totalBet} 🪙` },
    { label: 'Biggest win', value: `${stats.biggestWin} 🪙` },
  ];

  return (
    <div className={styles.grid}>
      {items.map(({ label, value }) => (
        <div key={label} className={styles.card}>
          <span className={styles.label}>{label}</span>
          <span className={styles.value}>{value}</span>
        </div>
      ))}
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import SlotMachine from './components/SlotMachine';
import Stats from './components/Stats';
import History from './components/History';
import { fetchHistory, fetchStats } from './api';
import styles from './App.module.css';

const STARTING_BALANCE = 500;

export default function App() {
  const [balance,  setBalance]  = useState(STARTING_BALANCE);
  const [history,  setHistory]  = useState([]);
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([fetchHistory(), fetchStats()])
      .then(([h, s]) => { setHistory(h); setStats(s); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleResult = useCallback((spin) => {
    setHistory(prev => [spin, ...prev].slice(0, 20));
    setStats(prev => {
      if (!prev) return prev;
      return {
        totalSpins:  prev.totalSpins + 1,
        totalBet:    prev.totalBet   + spin.bet,
        totalWon:    prev.totalWon   + spin.winnings,
        totalNet:    prev.totalNet   + spin.net,
        biggestWin:  Math.max(prev.biggestWin, spin.winnings),
      };
    });
  }, []);

  const handleReset = () => {
    setBalance(STARTING_BALANCE);
  };

  const broke = balance <= 0;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>🎰 Lucky Slots</h1>
        <div className={styles.balanceBar}>
          <span className={styles.balanceLabel}>Balance</span>
          <span className={`${styles.balance} ${broke ? styles.broke : ''}`}>
            {balance} 🪙
          </span>
          <button className={styles.resetBtn} onClick={handleReset}>Reset</button>
        </div>
      </header>

      <main className={styles.main}>
        {broke ? (
          <div className={styles.brokeScreen}>
            <p>💸 You're broke!</p>
            <button className={styles.resetBtn} onClick={handleReset}>
              Get 500 coins & try again
            </button>
          </div>
        ) : (
          <SlotMachine
            balance={balance}
            setBalance={setBalance}
            onResult={handleResult}
          />
        )}

        {!loading && (
          <>
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Stats</h2>
              <Stats stats={stats} />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Last 20 spins</h2>
              <History history={history} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}

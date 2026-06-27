import { useEffect, useRef } from 'react';
import styles from './Reel.module.css';

const SYMBOLS  = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣'];
const CELL_H   = 110;
const VISIBLE  = 3;
const FINAL_IDX = 40; // finalSymbol lives here in every strip

function rand() {
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
}

// easeOutQuint — smooth, natural deceleration
function easeOutQuint(t) {
  return 1 - Math.pow(1 - t, 5);
}

// Strip: 40 randoms → finalSymbol → 3 randoms (buffer so bottom isn't bare)
function buildStrip(finalSymbol) {
  const s = Array.from({ length: FINAL_IDX }, rand);
  s.push(finalSymbol);
  s.push(rand(), rand(), rand());
  return s;
}

function renderStrip(el, symbols) {
  el.innerHTML = '';
  symbols.forEach((sym) => {
    const div = document.createElement('div');
    div.style.cssText = `
      height:${CELL_H}px;
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:3.8rem;
      line-height:1;
      user-select:none;
    `;
    div.textContent = sym;
    el.appendChild(div);
  });
}

// pos = (index of cell in centre row) * CELL_H
// translateY = CELL_H - pos
// Downward scroll → pos decreases → translateY increases → strip moves down ✓
function applyPos(el, pos) {
  if (el) el.style.transform = `translateY(${CELL_H - pos}px)`;
}

export default function Reel({ symbol, phase, winner }) {
  const drumRef   = useRef(null);
  const stripRef  = useRef(null);
  const rafRef    = useRef(null);
  const posRef    = useRef(FINAL_IDX * CELL_H); // track current pos across phases
  const symbolRef = useRef(symbol);

  useEffect(() => { symbolRef.current = symbol; }, [symbol]);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);

    if (phase === 'spinning') {
      const strip = buildStrip(symbolRef.current);
      renderStrip(stripRef.current, strip);

      // Start in the middle of the strip so there are symbols visible immediately
      const START = (FINAL_IDX - 4) * CELL_H;
      posRef.current = START;
      applyPos(stripRef.current, START);

      const SPEED  = 20;               // px per ideal 16.67ms frame
      const WRAP_LO = 2 * CELL_H;      // when pos drops this low, jump back up
      const WRAP_HI = (FINAL_IDX - 4) * CELL_H;
      let pos  = START;
      let last = null;

      const loop = (ts) => {
        if (last === null) last = ts;
        const dt = Math.min(ts - last, 32);
        last = ts;
        pos -= SPEED * (dt / 16.67); // decrease pos = scroll down
        if (pos <= WRAP_LO) pos = WRAP_HI; // seamless wrap
        posRef.current = pos;
        applyPos(stripRef.current, pos);
        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);

    } else if (phase === 'stopping') {
      // Rebuild strip fresh — finalSymbol is always at FINAL_IDX
      const strip = buildStrip(symbolRef.current);
      renderStrip(stripRef.current, strip);

      const TARGET   = FINAL_IDX * CELL_H;
      // Start from wherever the free-spin left off, but always ABOVE the target
      // (higher pos = further up the strip = we still need to scroll down to reach target)
      // Clamp to be at least 6 cells above target so decel feels substantial
      const rawStart = posRef.current;
      // Since pos decreases as we scroll down, "above target" = pos > TARGET
      // After wrap the pos could be anywhere. Normalise to be 6–14 cells above target.
      const START = TARGET + CELL_H * 10; // always start 10 cells above target
      posRef.current = START;
      applyPos(stripRef.current, START);

      const DURATION = 1800;
      let startTs    = null;

      const decel = (ts) => {
        if (!startTs) startTs = ts;
        const p   = Math.min((ts - startTs) / DURATION, 1);
        // pos goes from START → TARGET (decreasing, scroll down)
        const pos = START - easeOutQuint(p) * (START - TARGET);
        posRef.current = pos;
        applyPos(stripRef.current, pos);
        if (p < 1) {
          rafRef.current = requestAnimationFrame(decel);
        }
      };

      rafRef.current = requestAnimationFrame(decel);
    }

    return () => cancelAnimationFrame(rafRef.current);
  }, [phase]);

  useEffect(() => {
    drumRef.current?.classList.toggle(styles.winner, !!winner);
  }, [winner]);

  return (
    <div ref={drumRef} className={styles.drum} style={{ height: CELL_H * VISIBLE }}>
      <div className={styles.centerBar} style={{ height: CELL_H }} />
      <div ref={stripRef} className={styles.strip} />
      <div className={styles.fadeTop} />
      <div className={styles.fadeBottom} />
    </div>
  );
}

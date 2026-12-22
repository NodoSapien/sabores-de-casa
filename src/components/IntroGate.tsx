import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './IntroGate.module.css';

const STORAGE_KEY = 'sabores-intro-v1';
const SEEN_CLASS = 'intro-seen';
const OPEN_EVENT = 'sabores:open-intro';
const EXIT_MS = 560;

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = ((-90 + i * 36) * Math.PI) / 180;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return points.join(' ');
}

// Ocho estrellas en arco dentro de la franja azul de la bandera.
const FLAG_STARS = Array.from({ length: 8 }, (_, index) => {
  const angle = ((200 + index * 20) * Math.PI) / 180;
  const cx = 130 + 25 * Math.cos(angle);
  const cy = 121 + 25 * Math.sin(angle);
  return starPoints(cx, cy, 5.8, 2.4);
});

// Silueta ondeante de la tela (mismo path para el clip y para la sombra).
const FLAG_CLOTH =
  'M 12 22 C 50 12 86 20 124 16 C 160 12 196 22 238 14 C 246 20 250 34 248 50 C 246 68 238 84 242 102 C 246 120 244 140 236 152 C 198 162 162 150 124 156 C 88 162 50 156 22 148 C 14 142 10 130 12 116 C 16 98 8 82 12 64 C 14 48 8 34 12 22 Z';

function readSeen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'seen';
  } catch {
    return false;
  }
}

function persistSeen(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, 'seen');
  } catch {
    /* Sin almacenamiento: la bienvenida se mostrará de nuevo la próxima visita. */
  }
}

export default function IntroGate() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const exitTimer = useRef<number | null>(null);

  // Al hidratar, respeta la visita anterior (el script inline ya ocultó el overlay).
  useEffect(() => {
    if (readSeen()) {
      setVisible(false);
      document.documentElement.classList.add(SEEN_CLASS);
    }
  }, []);

  // Bloquea el scroll y lleva el foco al botón mientras la bienvenida está abierta.
  useEffect(() => {
    if (!visible) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => buttonRef.current?.focus(), 90);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

  // Permite volver a abrir la bienvenida desde la cabecera de la mesa.
  useEffect(() => {
    const open = () => {
      if (exitTimer.current !== null) {
        window.clearTimeout(exitTimer.current);
        exitTimer.current = null;
      }
      document.documentElement.classList.remove(SEEN_CLASS);
      setLeaving(false);
      setVisible(true);
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  useEffect(
    () => () => {
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
    },
    [],
  );

  const handleEnter = useCallback(() => {
    if (leaving) return;
    persistSeen();
    setLeaving(true);
    exitTimer.current = window.setTimeout(() => {
      document.documentElement.classList.add(SEEN_CLASS);
      setLeaving(false);
      setVisible(false);
      exitTimer.current = null;
    }, EXIT_MS);
  }, [leaving]);

  if (!visible) return null;

  return (
    <div
      className={`${styles.gate} intro-gate${leaving ? ` ${styles.leaving}` : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
      aria-describedby="intro-desc"
      data-intro-gate
      onKeyDown={(event) => {
        if (event.key === 'Escape') handleEnter();
      }}
    >
      <div className={styles.inner}>
        <p className={`eyebrow ${styles.eyebrow}`}>Recetario casero venezolano</p>

        <div className={styles.flagStage} aria-hidden="true">
          <div className={styles.flagSway}>
            <svg className={styles.flag} viewBox="0 0 260 172" role="presentation" focusable="false">
              <defs>
                <clipPath id="intro-flag-cloth">
                  <path d={FLAG_CLOTH} />
                </clipPath>
                <linearGradient id="intro-flag-folds" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#1a0c04" stopOpacity="0.26" />
                  <stop offset="0.08" stopColor="#ffffff" stopOpacity="0.24" />
                  <stop offset="0.17" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="0.3" stopColor="#1a0c04" stopOpacity="0.14" />
                  <stop offset="0.42" stopColor="#ffffff" stopOpacity="0.24" />
                  <stop offset="0.53" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="0.64" stopColor="#1a0c04" stopOpacity="0.16" />
                  <stop offset="0.77" stopColor="#ffffff" stopOpacity="0.26" />
                  <stop offset="0.87" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="0.95" stopColor="#1a0c04" stopOpacity="0.16" />
                  <stop offset="1" stopColor="#ffffff" stopOpacity="0.1" />
                </linearGradient>
                <linearGradient id="intro-flag-light" x1="0" y1="0" x2="0.25" y2="1">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
                  <stop offset="0.32" stopColor="#ffffff" stopOpacity="0.03" />
                  <stop offset="0.72" stopColor="#1a0c04" stopOpacity="0.05" />
                  <stop offset="1" stopColor="#1a0c04" stopOpacity="0.26" />
                </linearGradient>
                <linearGradient id="intro-flag-sheen" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g clipPath="url(#intro-flag-cloth)">
                <rect x="0" y="0" width="260" height="86" fill="#ffcc00" />
                <rect x="0" y="86" width="260" height="38" fill="#00247d" />
                <rect x="0" y="124" width="260" height="56" fill="#cf142b" />
                {FLAG_STARS.map((points, index) => (
                  <polygon key={index} points={points} fill="#fffdf5" />
                ))}
                <rect x="0" y="0" width="260" height="172" fill="url(#intro-flag-folds)" />
                <rect x="0" y="0" width="260" height="172" fill="url(#intro-flag-light)" />
                <rect
                  className={styles.flagSheen}
                  x="0"
                  y="-10"
                  width="52"
                  height="190"
                  fill="url(#intro-flag-sheen)"
                />
              </g>
            </svg>
          </div>
        </div>

        <h1 id="intro-title" className={styles.title}>
          <span>Para cuando quieras probar</span>
          <em>algo nuevo en la cocina.</em>
        </h1>

        <p id="intro-desc" className={styles.lede}>
          10 de mis favoritos de Venezuela (5 bebidas y 5 platos), con una guía rápida de cómo
          conseguir los ingredientes allá en México.
        </p>


        <button ref={buttonRef} type="button" className={styles.enter} onClick={handleEnter}>
          Pasar a la mesa
          <span className={styles.arrow} aria-hidden="true">
            →
          </span>
        </button>

        <p className={styles.hint}>Solo se muestra una vez; después te recibe la mesa.</p>

        <p className={styles.foot}>Hecho en casa · Caracas → México</p>
      </div>
    </div>
  );
}

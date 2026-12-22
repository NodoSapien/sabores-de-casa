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
  const cx = 90 + 19 * Math.cos(angle);
  const cy = 85 + 19 * Math.sin(angle);
  return starPoints(cx, cy, 2.7, 1.1);
});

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
            <svg className={styles.flag} viewBox="0 0 180 120" role="presentation" focusable="false">
              <defs>
                <linearGradient id="intro-flag-sheen" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
                  <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="1" stopColor="#000000" stopOpacity="0.14" />
                </linearGradient>
              </defs>
              <rect width="180" height="60" fill="#ffcc00" />
              <rect y="60" width="180" height="30" fill="#00247d" />
              <rect y="90" width="180" height="30" fill="#cf142b" />
              {FLAG_STARS.map((points, index) => (
                <polygon key={index} points={points} fill="#ffffff" />
              ))}
              <rect width="180" height="120" fill="url(#intro-flag-sheen)" />
            </svg>
          </div>
        </div>

        <h1 id="intro-title" className={styles.title}>
          <span>Que me conozcas</span>
          <em>a través de lo que como.</em>
        </h1>

        <p id="intro-desc" className={styles.lede}>
          Diez recetas de casa —cinco bebidas y cinco platos— con su historia y una guía para
          conseguir los ingredientes en México.
        </p>

        <p className={styles.signature}>Feliz Navidad, Jean.</p>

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

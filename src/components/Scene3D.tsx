import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three';
import type { Group, PerspectiveCamera } from 'three';
import type { SceneItem } from '../types/scene';
import { Flag3D } from './three/Flag3D';
import { PolaroidCard } from './three/PolaroidCard';
import './three/scene.css';

type Scene3DProps = { items: SceneItem[] };
type MutableValue<T> = { current: T };

const SCENE_BG = '#17100c';

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return reduced;
}

function createWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const gradient = context.createRadialGradient(512, 512, 30, 512, 512, 520);
  gradient.addColorStop(0, '#8a6040');
  gradient.addColorStop(0.55, '#744d32');
  gradient.addColorStop(1, '#4d3021');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1024, 1024);

  for (let ring = 0; ring < 32; ring += 1) {
    const radius = 30 + ring * 15;
    context.beginPath();
    context.ellipse(
      512 + Math.sin(ring * 0.7) * 10,
      512 + Math.cos(ring * 0.4) * 8,
      radius,
      radius * (0.96 + Math.sin(ring) * 0.015),
      0,
      0,
      Math.PI * 2,
    );
    context.strokeStyle = `rgba(218, 164, 112, ${0.025 + (ring % 4) * 0.008})`;
    context.lineWidth = 2 + (ring % 3);
    context.stroke();
  }

  for (let grain = 0; grain < 115; grain += 1) {
    const y = Math.random() * 1024;
    context.beginPath();
    context.moveTo(0, y);
    context.bezierCurveTo(300, y - 10, 700, y + 10, 1024, y + Math.sin(grain) * 8);
    context.strokeStyle = `rgba(35, 18, 10, ${Math.random() * 0.045})`;
    context.lineWidth = 1 + Math.random() * 2;
    context.stroke();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createBackdropTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const gradient = context.createRadialGradient(256, 256, 10, 256, 256, 256);
  gradient.addColorStop(0, 'rgba(222, 146, 90, 0.5)');
  gradient.addColorStop(0.4, 'rgba(137, 78, 45, 0.26)');
  gradient.addColorStop(1, 'rgba(23, 16, 12, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 512);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function Backdrop() {
  const texture = useMemo(() => createBackdropTexture(), []);
  useEffect(() => () => texture?.dispose(), [texture]);

  return (
    <mesh position={[0, 3.4, -6.5]} scale={[24, 13, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={texture ?? undefined}
        transparent
        opacity={0.92}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

function Table() {
  const texture = useMemo(() => createWoodTexture(), []);
  useEffect(() => () => texture?.dispose(), [texture]);

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.78, 0]} receiveShadow>
        <cylinderGeometry args={[5.2, 5.2, 0.2, 96]} />
        <meshStandardMaterial map={texture ?? undefined} color="#8a6040" roughness={0.46} />
      </mesh>
      <mesh position={[0, 0.59, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.42, 0.42, 32]} />
        <meshStandardMaterial color="#493021" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[1.5, 1.78, 0.12, 64]} />
        <meshStandardMaterial color="#563725" roughness={0.62} />
      </mesh>
    </group>
  );
}

function LightsAndAtmosphere() {
  return (
    <>
      <color attach="background" args={[SCENE_BG]} />
      <fog attach="fog" args={[SCENE_BG, 14, 30]} />
      <ambientLight intensity={1.05} color="#f4d5b1" />
      <directionalLight position={[-4, 8, 7]} intensity={2.1} color="#ffe2c2" />
      <directionalLight position={[2, 4, 9]} intensity={1.5} color="#fff1de" />
      <pointLight position={[4.5, 5, -2]} intensity={95} distance={16} color="#d58a54" />
      <spotLight
        position={[0, 8.5, 2.5]}
        angle={0.7}
        penumbra={0.85}
        intensity={110}
        distance={18}
        color="#ffd2a0"
      />
    </>
  );
}

function CameraSetup({ mobile }: { mobile: boolean }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;

  useEffect(() => {
    if (mobile) {
      camera.position.set(0, 2.35, 10.6);
      camera.fov = 40;
      camera.lookAt(0, 1.92, 0);
    } else {
      camera.position.set(0, 3.25, 9.7);
      camera.fov = 38;
      camera.lookAt(0, 2.75, 0);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, mobile]);

  return null;
}

function DesktopCards({
  items,
  reducedMotion,
  onHover,
  onNavigate,
}: {
  items: SceneItem[];
  reducedMotion: boolean;
  onHover: (item: SceneItem | null) => void;
  onNavigate: (item: SceneItem) => void;
}) {
  const groupRef = useRef<Group>(null);

  const centerX = useMemo(
    () => items.reduce((sum, item) => sum + item.position[0], 0) / Math.max(items.length, 1),
    [items],
  );
  const spread = useMemo(
    () => Math.max(...items.map((item) => Math.abs(item.position[0] - centerX)), 1),
    [items, centerX],
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.position.y = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.45) * 0.008;
  });

  return (
    <group ref={groupRef}>
      {items.map((item, index) => (
        <PolaroidCard
          key={item.slug}
          item={item}
          position={item.position}
          rotation={[-0.05, -((item.position[0] - centerX) / spread) * 0.17, 0]}
          reducedMotion={reducedMotion}
          floatPhase={index * 0.72}
          onHover={() => onHover(item)}
          onLeave={() => onHover(null)}
          onClick={() => onNavigate(item)}
        />
      ))}
    </group>
  );
}

function MobileCards({
  items,
  activeIndex,
  rotation,
  dragging,
  reducedMotion,
  onChoose,
}: {
  items: SceneItem[];
  activeIndex: number;
  rotation: MutableValue<number>;
  dragging: MutableValue<boolean>;
  reducedMotion: boolean;
  onChoose: (index: number) => void;
}) {
  const groupRef = useRef<Group>(null);
  const { size } = useThree();
  const aspect = size.width / Math.max(size.height, 1);
  const radius = MathUtils.clamp(1.5 + aspect * 2.4, 2.45, 2.85);
  const step = (Math.PI * 2) / Math.max(items.length, 1);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const target = -activeIndex * step;
    if (!dragging.current) {
      if (!reducedMotion) rotation.current = MathUtils.damp(rotation.current, target, 4.4, delta);
      else rotation.current = target;
    }
    groupRef.current.rotation.y = rotation.current;
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {items.map((item, index) => {
        const angle = index * step;
        const isActive = index === activeIndex;
        return (
          <PolaroidCard
            key={item.slug}
            item={item}
            position={[Math.sin(angle) * radius, 1.98, Math.cos(angle) * radius]}
            rotation={[-0.035, angle, 0]}
            active={isActive}
            reducedMotion={reducedMotion}
            onClick={() => onChoose(index)}
          />
        );
      })}
    </group>
  );
}

function SceneContents({
  items,
  mobile,
  activeIndex,
  rotation,
  dragging,
  reducedMotion,
  onChoose,
  onHover,
  onNavigate,
}: {
  items: SceneItem[];
  mobile: boolean;
  activeIndex: number;
  rotation: MutableValue<number>;
  dragging: MutableValue<boolean>;
  reducedMotion: boolean;
  onChoose: (index: number) => void;
  onHover: (item: SceneItem | null) => void;
  onNavigate: (item: SceneItem) => void;
}) {
  const { size } = useThree();
  const aspect = size.width / Math.max(size.height, 1);
  const desktopScale = MathUtils.clamp(aspect / 1.62, 0.5, 1);

  return (
    <>
      <LightsAndAtmosphere />
      <CameraSetup mobile={mobile} />
      <Backdrop />
      <Table />
      <ContactShadows
        position={[0, 0.885, 0]}
        opacity={0.38}
        scale={10.5}
        blur={2.8}
        far={5}
        resolution={512}
        color="#180d08"
      />
      {mobile ? (
        <>
          <group position={[-0.34, 0.9, -1.25]} rotation={[0, -0.08, 0]} scale={1.04}>
            <Flag3D reducedMotion={reducedMotion} />
          </group>
          <Suspense fallback={null}>
            <MobileCards
              items={items}
              activeIndex={activeIndex}
              rotation={rotation}
              dragging={dragging}
              reducedMotion={reducedMotion}
              onChoose={onChoose}
            />
          </Suspense>
        </>
      ) : (
        <group scale={desktopScale}>
          <group position={[4.0, 0.9, -1.0]} rotation={[0, -0.22, 0]} scale={0.95}>
            <Flag3D reducedMotion={reducedMotion} />
          </group>
          <Suspense fallback={null}>
            <DesktopCards
              items={items}
              reducedMotion={reducedMotion}
              onHover={onHover}
              onNavigate={onNavigate}
            />
          </Suspense>
        </group>
      )}
    </>
  );
}

export default function Scene3D({ items }: Scene3DProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [mobile, setMobile] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredItem, setHoveredItem] = useState<SceneItem | null>(null);
  const rotation = useRef(0);
  const isDragging = useRef(false);
  const hoverTimer = useRef<number | null>(null);
  const drag = useRef({ active: false, startX: 0, startRotation: 0, moved: false });
  const step = (Math.PI * 2) / Math.max(items.length, 1);
  const activeItem = items[activeIndex];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const update = () => setMobile(root.clientWidth / Math.max(root.clientHeight, 1) < 1.4);
    const observer = new ResizeObserver(update);
    observer.observe(root);
    update();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobile) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft')
        setActiveIndex((index) => (index - 1 + items.length) % items.length);
      if (event.key === 'ArrowRight') setActiveIndex((index) => (index + 1) % items.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [items.length, mobile]);

  const navigateTo = useCallback((item: SceneItem) => {
    import('astro:transitions/client').then(({ navigate }) => {
      void navigate(`/recetas/${item.slug}`);
    });
  }, []);

  const setHovered = useCallback((item: SceneItem | null) => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    if (item) {
      setHoveredItem(item);
      return;
    }
    hoverTimer.current = window.setTimeout(() => setHoveredItem(null), 180);
  }, []);

  const selectCard = useCallback(
    (index: number) => {
      if (drag.current.moved) {
        drag.current.moved = false;
        return;
      }
      if (index === activeIndex) {
        const item = items[index];
        if (item) navigateTo(item);
      } else {
        setActiveIndex(index);
      }
    },
    [activeIndex, items, navigateTo],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!mobile || (event.target as HTMLElement).closest('.scene3d-overlay')) return;
    drag.current = {
      active: true,
      startX: event.clientX,
      startRotation: rotation.current,
      moved: false,
    };
    isDragging.current = true;
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current.active || !mobile) return;
    const delta = event.clientX - drag.current.startX;
    if (Math.abs(delta) > 6) drag.current.moved = true;
    if (drag.current.moved) rotation.current = drag.current.startRotation + delta * 0.0065;
  };

  const onPointerUp = () => {
    if (!drag.current.active || !mobile) return;
    drag.current.active = false;
    isDragging.current = false;
    if (drag.current.moved) {
      const nearest = Math.round(-rotation.current / step);
      setActiveIndex(((nearest % items.length) + items.length) % items.length);
      window.setTimeout(() => {
        drag.current.moved = false;
      }, 80);
    }
  };

  const previous = () => setActiveIndex((index) => (index - 1 + items.length) % items.length);
  const next = () => setActiveIndex((index) => (index + 1) % items.length);

  return (
    <div
      className={`scene3d-root${mobile ? ' scene3d-root--mobile' : ''}`}
      ref={rootRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: true }}
        camera={{ position: [0, 3.25, 9.7], fov: 38, near: 0.1, far: 60 }}
        onCreated={({ camera }) => camera.lookAt(0, 2.75, 0)}
        style={{ position: 'absolute', inset: 0 }}
      >
        <SceneContents
          items={items}
          mobile={mobile}
          activeIndex={activeIndex}
          rotation={rotation}
          dragging={isDragging}
          reducedMotion={reducedMotion}
          onChoose={selectCard}
          onHover={setHovered}
          onNavigate={navigateTo}
        />
      </Canvas>

      {mobile && activeItem ? (
        <div className="scene3d-overlay scene3d-overlay--mobile">
          <div className="scene3d-overlay__copy" aria-live="polite">
            <p className="scene3d-overline">
              {activeItem.kind === 'bebida' ? 'BEBIDA' : 'PLATO'} ·{' '}
              {String(activeItem.order).padStart(2, '0')}
            </p>
            <h2>{activeItem.title}</h2>
            <p className="scene3d-tagline">{activeItem.tagline}</p>
          </div>
          <div className="scene3d-controls">
            <button type="button" aria-label="Receta anterior" onClick={previous}>
              ‹
            </button>
            <a
              href={`/recetas/${activeItem.slug}`}
              onClick={(event) => {
                event.preventDefault();
                navigateTo(activeItem);
              }}
            >
              Leer la receta →
            </a>
            <button type="button" aria-label="Siguiente receta" onClick={next}>
              ›
            </button>
          </div>
          <p className="scene3d-hint">Desliza para girar · Toca la tarjeta del frente</p>
        </div>
      ) : hoveredItem && !mobile ? (
        <button
          type="button"
          className="scene3d-overlay scene3d-overlay--desktop"
          onPointerEnter={() => {
            if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
          }}
          onPointerLeave={() => setHovered(null)}
          onClick={() => navigateTo(hoveredItem)}
        >
          <span className="scene3d-overline">
            {hoveredItem.kind === 'bebida' ? 'BEBIDA' : 'PLATO'} ·{' '}
            {String(hoveredItem.order).padStart(2, '0')}
          </span>
          <span className="scene3d-overlay__title">{hoveredItem.title}</span>
          <span className="scene3d-tagline">{hoveredItem.tagline}</span>
          <span className="scene3d-link">Leer la receta →</span>
        </button>
      ) : null}
    </div>
  );
}

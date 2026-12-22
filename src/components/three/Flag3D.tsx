import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  CanvasTexture,
  DoubleSide,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector2,
} from 'three';

type Flag3DProps = {
  position?: [number, number, number];
  reducedMotion?: boolean;
};

const FLAG_WIDTH = 2.02;
const FLAG_HEIGHT = FLAG_WIDTH * (2 / 3);
const CLOTH_SEGMENTS_X = 88;
const CLOTH_SEGMENTS_Y = 58;
const BRASS = '#b98b49';

function drawFivePointStar(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
) {
  context.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    const pointRadius = point % 2 === 0 ? radius : radius * 0.43;
    const px = x + Math.cos(angle) * pointRadius;
    const py = y + Math.sin(angle) * pointRadius;
    if (point === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  context.fill();
}

function createFlagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1366;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const { width, height } = canvas;
  const yellowHeight = height * 0.5;
  const blueHeight = height * 0.25;
  const blueTop = yellowHeight;
  const redTop = yellowHeight + blueHeight;

  context.fillStyle = '#ffd21a';
  context.fillRect(0, 0, width, yellowHeight);
  context.fillStyle = '#0b4fa8';
  context.fillRect(0, blueTop, width, blueHeight);
  context.fillStyle = '#d51f39';
  context.fillRect(0, redTop, width, height - redTop);

  // Fine, low-contrast threads give the painted colors a woven surface.
  context.save();
  context.beginPath();
  context.rect(0, 0, width, height);
  context.clip();
  context.lineWidth = 1;
  for (let x = 1; x < width; x += 4) {
    const shade = Math.sin(x * 0.37) > 0 ? 1 : 0;
    context.strokeStyle = shade
      ? 'rgba(255,255,255,0.035)'
      : 'rgba(37,23,12,0.025)';
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let y = 2; y < height; y += 6) {
    context.strokeStyle =
      Math.sin(y * 0.21) > 0
        ? 'rgba(255,255,255,0.025)'
        : 'rgba(25,18,14,0.018)';
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  const edgeShade = context.createLinearGradient(0, 0, width, 0);
  edgeShade.addColorStop(0, 'rgba(50,27,9,0.11)');
  edgeShade.addColorStop(0.07, 'rgba(255,255,255,0.035)');
  edgeShade.addColorStop(0.9, 'rgba(255,255,255,0.025)');
  edgeShade.addColorStop(1, 'rgba(44,20,12,0.13)');
  context.fillStyle = edgeShade;
  context.fillRect(0, 0, width, height);

  const hemShade = context.createLinearGradient(0, 0, 0, height);
  hemShade.addColorStop(0, 'rgba(50,27,9,0.14)');
  hemShade.addColorStop(0.025, 'rgba(255,255,255,0.06)');
  hemShade.addColorStop(0.975, 'rgba(255,255,255,0.035)');
  hemShade.addColorStop(1, 'rgba(44,20,12,0.14)');
  context.fillStyle = hemShade;
  context.fillRect(0, 0, width, height);
  context.restore();

  // A double stitch line marks the reinforced hoist; dashed hems finish the edges.
  context.save();
  context.strokeStyle = 'rgba(249,231,187,0.48)';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(22, 18);
  context.lineTo(22, height - 18);
  context.stroke();
  context.setLineDash([9, 10]);
  context.lineWidth = 2;
  context.strokeStyle = 'rgba(73,39,22,0.3)';
  for (const seamY of [18, height - 18]) {
    context.beginPath();
    context.moveTo(34, seamY);
    context.lineTo(width - 18, seamY);
    context.stroke();
  }
  context.setLineDash([]);

  const starRadius = 50;
  const arcCenterY = blueTop + blueHeight * 0.58;
  context.fillStyle = '#fffdf5';
  context.shadowColor = 'rgba(0,23,64,0.34)';
  context.shadowBlur = 4;
  for (let index = 0; index < 8; index += 1) {
    const progress = index / 7;
    const x = width * (0.305 + progress * 0.39);
    const y = arcCenterY - Math.sin(progress * Math.PI) * blueHeight * 0.23;
    drawFivePointStar(context, x, y, starRadius);
  }
  context.restore();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

function createFlagGeometry() {
  const geometry = new PlaneGeometry(
    FLAG_WIDTH,
    FLAG_HEIGHT,
    CLOTH_SEGMENTS_X,
    CLOTH_SEGMENTS_Y,
  );
  // Pin the hoist to the pole: the free edge can billow while this seam stays put.
  geometry.translate(FLAG_WIDTH / 2, 0, 0);
  return geometry;
}

function createBaseGeometry() {
  return new LatheGeometry(
    [
      new Vector2(0, 0),
      new Vector2(0.115, 0),
      new Vector2(0.16, 0.025),
      new Vector2(0.17, 0.055),
      new Vector2(0.145, 0.08),
      new Vector2(0.105, 0.095),
      new Vector2(0.095, 0.135),
      new Vector2(0.15, 0.155),
      new Vector2(0.18, 0.18),
      new Vector2(0.175, 0.205),
      new Vector2(0.125, 0.225),
      new Vector2(0.075, 0.255),
      new Vector2(0, 0.255),
    ],
    48,
  );
}

export function Flag3D({ position = [0, 0, 0], reducedMotion = false }: Flag3DProps) {
  const flagRef = useRef<Mesh>(null);
  const geometry = useMemo(createFlagGeometry, []);
  const basePositions = useMemo(
    () => new Float32Array(geometry.attributes.position.array),
    [geometry],
  );
  const baseGeometry = useMemo(createBaseGeometry, []);
  const texture = useMemo(createFlagTexture, []);

  const brassMaterial = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: BRASS,
        metalness: 0.88,
        roughness: 0.26,
        clearcoat: 0.52,
        clearcoatRoughness: 0.22,
      }),
    [],
  );
  const poleMaterial = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: '#c69c58',
        metalness: 0.9,
        roughness: 0.22,
        clearcoat: 0.62,
        clearcoatRoughness: 0.18,
      }),
    [],
  );
  const clothMaterial = useMemo(
    () =>
      new MeshPhysicalMaterial({
        map: texture ?? undefined,
        color: '#ffffff',
        roughness: 0.76,
        metalness: 0,
        sheen: 0.42,
        sheenColor: '#ffeccb',
        sheenRoughness: 0.8,
        specularIntensity: 0.3,
        clearcoat: 0.05,
        toneMapped: false,
        side: DoubleSide,
      }),
    [texture],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      baseGeometry.dispose();
      texture?.dispose();
      brassMaterial.dispose();
      poleMaterial.dispose();
      clothMaterial.dispose();
    },
    [baseGeometry, brassMaterial, clothMaterial, geometry, poleMaterial, texture],
  );

  useFrame(({ clock }) => {
    const flag = flagRef.current;
    if (!flag) return;

    const positions = flag.geometry.getAttribute('position') as BufferAttribute;
    // Keep a soft, sculpted wave even when motion is reduced; only the time is frozen.
    const time = reducedMotion ? 0.82 : clock.elapsedTime * 1.42;
    for (let index = 0; index < positions.count; index += 1) {
      const offset = index * 3;
      const x = basePositions[offset] ?? 0;
      const y = basePositions[offset + 1] ?? 0;
      const progress = Math.max(0, Math.min(1, x / FLAG_WIDTH));
      const envelope = Math.pow(progress, 1.08);
      const phase = time - progress * 5.2 + y * 2.35;
      const broadFold = Math.sin(phase);
      const fineFold = Math.sin(time * 0.74 - progress * 9.1 + y * 4.4);
      const crossFold = Math.sin(progress * Math.PI * 5.2 + y * 1.35 + 0.45);
      const flutter = reducedMotion
        ? 0
        : Math.sin(time * 2.1 - progress * 4.6 + y * 2.1) * 0.025 * envelope;
      const depth =
        envelope * (0.105 * broadFold + 0.042 * fineFold + 0.028 * crossFold) + flutter;
      const droop = -0.075 * progress * progress;
      const twist =
        progress * progress * (y / (FLAG_HEIGHT / 2)) * Math.sin(time * 0.68 - progress * 2.4) * 0.048;
      const tipCurl =
        Math.pow(progress, 2.4) * Math.sin(time * 0.9 + y * 2.6) * 0.035;

      positions.setX(index, x + tipCurl);
      positions.setY(index, y + droop + twist);
      positions.setZ(index, depth);
    }
    positions.needsUpdate = true;
    flag.geometry.computeVertexNormals();
  });

  return (
    <group position={position}>
      {/* Turned, tiered brass foot, seated just above the tabletop. */}
      <mesh geometry={baseGeometry} material={brassMaterial} position={[0, -0.02, 0]} castShadow receiveShadow />
      <mesh position={[0, 0.285, 0]} material={brassMaterial} castShadow>
        <cylinderGeometry args={[0.105, 0.13, 0.055, 40]} />
      </mesh>
      <mesh position={[0, 1.825, 0]} material={poleMaterial} castShadow>
        <cylinderGeometry args={[0.014, 0.022, 3.04, 28]} />
      </mesh>
      <mesh position={[0, 3.39, 0]} scale={[0.82, 1.12, 0.82]} material={brassMaterial} castShadow>
        <sphereGeometry args={[0.045, 24, 16]} />
      </mesh>
      <mesh position={[0, 3.51, 0]} material={poleMaterial} castShadow>
        <coneGeometry args={[0.055, 0.2, 20]} />
      </mesh>

      {/* Small rings and clips secure the hoist without visually thickening the pole. */}
      {[2.025, 3.365].map((y) => (
        <group key={y} position={[0.027, y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMaterial}>
            <torusGeometry args={[0.027, 0.0065, 10, 28]} />
          </mesh>
          <mesh position={[0.012, 0, 0.002]} material={brassMaterial}>
            <sphereGeometry args={[0.012, 12, 10]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.39, 0]} material={brassMaterial}>
        <torusGeometry args={[0.027, 0.006, 10, 24]} />
      </mesh>

      <mesh
        ref={flagRef}
        geometry={geometry}
        material={clothMaterial}
        position={[0.026, 2.695, 0]}
        castShadow
        receiveShadow
      />
    </group>
  );
}

export default Flag3D;

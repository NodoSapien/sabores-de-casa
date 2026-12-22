import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';

type Flag3DProps = {
  position?: [number, number, number];
  reducedMotion?: boolean;
};

function makeFlagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) return null;

  context.fillStyle = '#f5c82f';
  context.fillRect(0, 0, 1024, 256);
  context.fillStyle = '#174a9c';
  context.fillRect(0, 256, 1024, 128);
  context.fillStyle = '#c92d36';
  context.fillRect(0, 384, 1024, 128);

  const drawStar = (x: number, y: number, radius: number) => {
    context.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const angle = -Math.PI / 2 + (point * Math.PI) / 5;
      const size = point % 2 === 0 ? radius : radius * 0.43;
      const px = x + Math.cos(angle) * size;
      const py = y + Math.sin(angle) * size;
      if (point === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fillStyle = '#fffaf0';
    context.fill();
  };

  for (let index = 0; index < 8; index += 1) {
    const progress = index / 7;
    drawStar(335 + progress * 354, 324 - Math.sin(progress * Math.PI) * 32, 18);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function Flag3D({ position = [0, 0, 0], reducedMotion = false }: Flag3DProps) {
  const flagRef = useRef<Mesh>(null);
  const geometry = useMemo(() => {
    const meshGeometry = new PlaneGeometry(1.62, 0.81, 40, 20);
    meshGeometry.translate(0.81, 0, 0);
    return meshGeometry;
  }, []);
  const basePositions = useMemo(
    () => new Float32Array(geometry.attributes.position.array),
    [geometry],
  );
  const texture = useMemo(() => makeFlagTexture(), []);
  const clothMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        map: texture ?? undefined,
        roughness: 0.8,
        metalness: 0.01,
        side: DoubleSide,
      }),
    [texture],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      texture?.dispose();
      clothMaterial.dispose();
    },
    [clothMaterial, geometry, texture],
  );

  useFrame(({ clock }) => {
    const flag = flagRef.current;
    if (!flag) return;
    const positionAttribute = flag.geometry.getAttribute('position') as BufferAttribute;
    const time = reducedMotion ? 0 : clock.elapsedTime;
    for (let index = 0; index < positionAttribute.count; index += 1) {
      const x = basePositions[index * 3] ?? 0;
      const y = basePositions[index * 3 + 1] ?? 0;
      const amplitude = Math.max(0, x / 1.62);
      const wave = reducedMotion
        ? 0
        : amplitude * (Math.sin(time * 2.3 - x * 2.9 + y * 1.3) * 0.14);
      positionAttribute.setZ(index, wave);
    }
    positionAttribute.needsUpdate = true;
    flag.geometry.computeVertexNormals();
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.24, 0.09, 40]} />
        <meshStandardMaterial color="#9b682f" metalness={0.78} roughness={0.25} />
      </mesh>
      <mesh position={[0, 1.64, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.052, 3.18, 20]} />
        <meshStandardMaterial color="#c1914d" metalness={0.84} roughness={0.22} />
      </mesh>
      <mesh position={[0, 3.3, 0]} castShadow>
        <sphereGeometry args={[0.095, 24, 16]} />
        <meshStandardMaterial color="#e1b96d" metalness={0.86} roughness={0.2} />
      </mesh>
      <mesh
        ref={flagRef}
        geometry={geometry}
        material={clothMaterial}
        position={[0.045, 2.82, 0]}
        castShadow
        receiveShadow
      />
    </group>
  );
}

export default Flag3D;

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import {
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  ClampToEdgeWrapping,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  LatheGeometry,
  MathUtils,
  Matrix4,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Shape,
  SphereGeometry,
  TextureLoader,
  TubeGeometry,
  Vector2,
  Vector3,
  Group,
} from 'three';
import type { BufferGeometry } from 'three';
import type { SceneItem } from '../../../types/scene';
import { withBase } from '../../../lib/url';

type DishModelProps = {
  item: SceneItem;
  position: [number, number, number];
  mobile?: boolean;
  active?: boolean;
  reducedMotion?: boolean;
  scale?: number;
  onHover?: () => void;
  onLeave?: () => void;
  onClick?: () => void;
};

/**
 * Texturas derivadas de las fotos reales de cada receta.
 * Las genera scripts/build-dish-textures.mjs a partir de public/images/recetas/*.webp.
 */
const TEXTURE_ROOT = withBase('/images/recetas/tex');
const PHOTO_TEXTURES = [
  'ponche-label',
  'ponche-medallion',
  'ponche-cap',
  'vitamina-top',
  'merengada-top',
  'chicha-top',
  'bollos-cheese',
  'torta-crumb',
  'torta-caramel',
  'tajadas-weave',
  'tajadas-plantain',
  'tajadas-cheese',
  'cachapa-top',
  'arepita-crust',
  'arepita-cheese',
  'arepita-wood',
] as const;

for (const name of PHOTO_TEXTURES) {
  useLoader.preload(TextureLoader, `${TEXTURE_ROOT}/${name}.webp`);
}

function usePhotoTexture(
  name: string,
  options?: { repeat?: [number, number]; offset?: [number, number] },
) {
  const texture = useLoader(TextureLoader, `${TEXTURE_ROOT}/${name}.webp`);
  const repeatX = options?.repeat?.[0] ?? 1;
  const repeatY = options?.repeat?.[1] ?? 1;
  const offsetX = options?.offset?.[0] ?? 0;
  const offsetY = options?.offset?.[1] ?? 0;
  useEffect(() => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const tiled = repeatX !== 1 || repeatY !== 1 || offsetX !== 0 || offsetY !== 0;
    texture.wrapS = tiled ? RepeatWrapping : ClampToEdgeWrapping;
    texture.wrapT = tiled ? RepeatWrapping : ClampToEdgeWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.offset.set(offsetX, offsetY);
    texture.needsUpdate = true;
  }, [texture, repeatX, repeatY, offsetX, offsetY]);
  return texture;
}

/** Proyección cenital: la textura cubre la pieza vista desde arriba (u = x, v = -z). */
function withTopDownUV<T extends BufferGeometry>(geometry: T): T {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!box || !position || !uv) return geometry;
  const width = Math.max(box.max.x - box.min.x, 1e-5);
  const depth = Math.max(box.max.z - box.min.z, 1e-5);
  for (let index = 0; index < position.count; index += 1) {
    const u = (position.getX(index) - box.min.x) / width;
    const v = (box.max.z - position.getZ(index)) / depth;
    uv.setXY(index, u, v);
  }
  uv.needsUpdate = true;
  return geometry;
}

/** Disco horizontal con una cúpula suave; UV cenital para telas de queso, crumb, etc. */
function makeDomedDisc(dome = 0.1, segments = 48) {
  const geometry = new CircleGeometry(1, segments);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const r2 = Math.min(1, x * x + z * z);
    position.setY(index, dome * (1 - r2));
  }
  geometry.computeVertexNormals();
  return withTopDownUV(geometry);
}

function makeLumpyDoughGeometry() {
  const geometry = new SphereGeometry(1, 32, 24);
  const positions = geometry.attributes.position;
  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    const wobble = 1 + Math.sin(x * 13 + z * 7) * 0.035 + Math.cos(y * 11 - z * 9) * 0.024;
    positions.setXYZ(index, x * wobble, y * wobble, z * wobble);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function TopDisc({
  name,
  y,
  radius,
  roughness = 0.86,
  color = '#ffffff',
}: {
  name: string;
  y: number;
  radius: number;
  roughness?: number;
  color?: string;
}) {
  const texture = usePhotoTexture(name);
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[radius, 48]} />
      <meshStandardMaterial map={texture} color={color} roughness={roughness} />
    </mesh>
  );
}

function Bottle() {
  const label = usePhotoTexture('ponche-label');
  const medallion = usePhotoTexture('ponche-medallion');
  const capTexture = usePhotoTexture('ponche-cap');

  const profile = useMemo(
    () =>
      new LatheGeometry(
        [
          new Vector2(0, 0),
          new Vector2(0.28, 0.02),
          new Vector2(0.39, 0.08),
          new Vector2(0.42, 0.17),
          new Vector2(0.42, 0.99),
          new Vector2(0.4, 1.13),
          new Vector2(0.34, 1.29),
          new Vector2(0.25, 1.45),
          new Vector2(0.18, 1.56),
          new Vector2(0.16, 1.63),
          new Vector2(0.16, 1.92),
          new Vector2(0, 1.92),
        ],
        64,
      ),
    [],
  );
  const liquid = useMemo(
    () =>
      new LatheGeometry(
        [
          new Vector2(0, 0.08),
          new Vector2(0.35, 0.08),
          new Vector2(0.39, 0.15),
          new Vector2(0.39, 0.94),
          new Vector2(0.37, 1.07),
          new Vector2(0.31, 1.2),
          new Vector2(0.24, 1.34),
          new Vector2(0, 1.34),
        ],
        64,
      ),
    [],
  );
  const labelGeo = useMemo(() => new CylinderGeometry(0.423, 0.423, 0.68, 64, 1, true, -0.69, 1.38), []);
  const neckBand = useMemo(() => new CylinderGeometry(0.205, 0.31, 0.24, 64, 1, true), []);
  const capSleeve = useMemo(() => new CylinderGeometry(0.162, 0.162, 0.34, 48, 1, true, -0.825, 1.65), []);

  return (
    <group>
      <mesh geometry={profile} castShadow>
        <meshPhysicalMaterial color="#ffffff" roughness={0.08} metalness={0} transparent opacity={0.16} clearcoat={1} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh geometry={liquid}>
        <meshPhysicalMaterial color="#dfc286" roughness={0.22} transparent opacity={0.94} clearcoat={0.38} />
      </mesh>
      <mesh geometry={labelGeo} position={[0, 0.62, 0]} castShadow>
        <meshStandardMaterial map={label} color="#ffffff" roughness={0.42} metalness={0.04} side={DoubleSide} />
      </mesh>
      <mesh geometry={neckBand} position={[0, 1.45, 0]} rotation={[0, Math.PI, 0]} castShadow>
        <meshStandardMaterial color="#17243a" metalness={0.12} roughness={0.48} />
      </mesh>
      <mesh position={[0, 1.445, 0.302]} rotation={[-0.16, 0, 0]} scale={[0.87, 1, 1]}>
        <circleGeometry args={[0.16, 48]} />
        <meshStandardMaterial map={medallion} color="#ffffff" roughness={0.5} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.28, 1.43, 0.23]} rotation={[0, 0, side * 0.12]}>
          <mesh>
            <boxGeometry args={[0.22, 0.12, 0.018]} />
            <meshStandardMaterial color="#182946" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0, 0.012]}>
            <boxGeometry args={[0.18, 0.008, 0.006]} />
            <meshStandardMaterial color="#d6b457" metalness={0.25} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[-0.27, 1.05, 0.31]} scale={[0.012, 0.42, 0.008]}>
        <sphereGeometry args={[1, 12, 16]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.32} />
      </mesh>
      <mesh position={[0.29, 0.91, 0.29]} scale={[0.009, 0.31, 0.006]}>
        <sphereGeometry args={[1, 12, 16]} />
        <meshBasicMaterial color="#fff5df" transparent opacity={0.22} />
      </mesh>
      <mesh position={[0, 1.93, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.035, 64]} />
        <meshStandardMaterial color="#caa64f" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.13, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.36, 64]} />
        <meshStandardMaterial color="#c81722" roughness={0.34} />
      </mesh>
      <mesh geometry={capSleeve} position={[0, 2.13, 0]}>
        <meshStandardMaterial map={capTexture} color="#ffffff" roughness={0.34} />
      </mesh>
      <mesh position={[0, 2.315, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.035, 64]} />
        <meshStandardMaterial color="#c81622" roughness={0.36} />
      </mesh>
    </group>
  );
}

function TopSpeckles({
  count,
  y,
  radius,
  colors,
  scale = 1,
  centerBias = 1,
}: {
  count: number;
  y: number;
  radius: number;
  colors: string[];
  scale?: number;
  centerBias?: number;
}) {
  const ref = useRef<InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    const position = new Vector3();
    const size = new Vector3();
    const rotation = new Quaternion();
    let seed = count * 29 + Math.round(y * 1000);
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let index = 0; index < count; index += 1) {
      const angle = random() * Math.PI * 2;
      const r = Math.pow(random(), centerBias) * radius;
      const speckScale = scale * (0.52 + random() * 0.8);
      position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      size.set(speckScale, speckScale * 0.34, speckScale);
      matrix.compose(position, rotation, size);
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, new Color(colors[Math.floor(random() * colors.length)]!));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [centerBias, colors, count, radius, scale, y]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 7, 5]} />
      <meshStandardMaterial color="#ffffff" roughness={0.9} />
    </instancedMesh>
  );
}

function PlasticCup({
  height,
  strawSide,
  strawTilt = 0.18,
  drinkTop,
  drinkBottom,
  topTexture,
  froth = false,
  cinnamon = false,
  iced = false,
  lime = false,
  riceBits = false,
  strawBack = false,
}: {
  height: number;
  strawSide: number;
  strawTilt?: number;
  drinkTop: string;
  drinkBottom: string;
  topTexture?: string;
  froth?: boolean;
  cinnamon?: boolean;
  iced?: boolean;
  lime?: boolean;
  riceBits?: boolean;
  strawBack?: boolean;
}) {
  const top = height - 0.12;
  const profile = useMemo(
    () =>
      new LatheGeometry(
        [
          new Vector2(0.35, 0),
          new Vector2(0.39, 0.025),
          new Vector2(0.45, height - 0.04),
          new Vector2(0.48, height - 0.015),
          new Vector2(0.45, height),
          new Vector2(0.42, height - 0.045),
        ],
        64,
      ),
    [height],
  );
  const liquidProfile = useMemo(
    () =>
      new LatheGeometry(
        [
          new Vector2(0.35, 0.035),
          new Vector2(0.38, 0.08),
          new Vector2(0.425, top - 0.1),
          new Vector2(0.425, top - 0.025),
          new Vector2(0, top - 0.025),
        ],
        64,
      ),
    [top],
  );
  const drinkTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, drinkTop);
    gradient.addColorStop(1, drinkBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [drinkBottom, drinkTop]);
  useEffect(() => () => drinkTexture?.dispose(), [drinkTexture]);
  const surfaceY = top + 0.012;
  const translucent = iced ? 0.93 : 1;

  return (
    <group>
      <mesh geometry={profile} castShadow>
        <meshPhysicalMaterial color="#ffffff" roughness={0.1} metalness={0} transparent opacity={0.17} clearcoat={1} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh geometry={liquidProfile} castShadow>
        <meshStandardMaterial
          map={drinkTexture ?? undefined}
          color={drinkTexture ? '#ffffff' : drinkTop}
          roughness={iced ? 0.22 : 0.32}
          transparent={translucent < 1}
          opacity={translucent}
        />
      </mesh>
      {froth && (
        <mesh position={[0, top - 0.004, 0]}>
          <cylinderGeometry args={[0.414, 0.414, 0.026, 48]} />
          <meshStandardMaterial color="#f4e5c7" roughness={0.92} />
        </mesh>
      )}
      {topTexture ? (
        <TopDisc name={topTexture} y={surfaceY} radius={0.412} roughness={0.82} color="#fff6e4" />
      ) : null}
      {[0.2, 0.4, 0.62, 0.82].map((fraction) => (
        <mesh key={`rib-${fraction}`} position={[0, fraction * (height - 0.1), 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.37 + fraction * 0.045, 0.0035, 5, 64]} />
          <meshBasicMaterial color="#fff8ec" transparent opacity={0.16} />
        </mesh>
      ))}
      <mesh position={[0, height - 0.018, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.45, 0.008, 6, 64]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.42} roughness={0.12} clearcoat={1} />
      </mesh>
      {froth && (
        <TopSpeckles
          count={topTexture ? 36 : 110}
          y={surfaceY + 0.008}
          radius={0.36}
          colors={['#fff2d6', '#d6bd91', '#ead8b2']}
          scale={0.009}
          centerBias={0.72}
        />
      )}
      {cinnamon && (
        <TopSpeckles
          count={topTexture ? 80 : 150}
          y={surfaceY + 0.01}
          radius={0.3}
          colors={['#65351e', '#8e4d27', '#a96a36']}
          scale={0.008}
          centerBias={0.55}
        />
      )}
      {riceBits &&
        Array.from({ length: 18 }, (_, index) => (
          <mesh
            key={`rice-${index}`}
            position={[
              Math.sin(index * 2.4) * (0.12 + (index % 5) * 0.045),
              Math.min(0.2 + (index % 7) * 0.15, top - 0.14),
              0.34 + Math.cos(index * 3.1) * 0.055,
            ]}
            scale={[0.023, 0.01, 0.014]}
          >
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={index % 3 ? '#ead3a5' : '#f7e9ca'} roughness={0.85} />
          </mesh>
        ))}
      {iced &&
        Array.from({ length: 3 }, (_, index) => (
          <mesh
            key={`ice-${index}`}
            position={[-0.19 + index * 0.17, surfaceY + 0.012, index % 2 ? 0.1 : -0.11]}
            rotation={[0.12, index * 0.7, 0.3]}
          >
            <boxGeometry args={[0.155, 0.125, 0.14]} />
            <meshPhysicalMaterial color="#eef9ff" transparent opacity={0.5} roughness={0.06} clearcoat={1} depthWrite={false} />
          </mesh>
        ))}
      {lime &&
        [-0.15, 0.18].map((x, index) => (
          <group key={`lime-${index}`} position={[x, surfaceY + 0.035, 0.02]} rotation={[0.02, index * 0.42, index ? 0.08 : -0.06]}>
            <mesh>
              <cylinderGeometry args={[0.19, 0.19, 0.036, 40]} />
              <meshStandardMaterial color="#4f8a2f" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.168, 0.168, 0.008, 40]} />
              <meshStandardMaterial color="#eef0bd" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.026, 0]}>
              <cylinderGeometry args={[0.148, 0.148, 0.006, 40]} />
              <meshStandardMaterial color="#d3e07f" roughness={0.72} />
            </mesh>
            {Array.from({ length: 8 }, (_, spoke) => (
              <mesh key={`flesh-${spoke}`} position={[0, 0.031, 0]} rotation={[0, (spoke / 8) * Math.PI * 2, 0]}>
                <boxGeometry args={[0.005, 0.004, 0.14]} />
                <meshStandardMaterial color="#fff8da" roughness={0.75} />
              </mesh>
            ))}
          </group>
        ))}
      <mesh position={[strawSide, top + 0.27, strawBack ? -0.17 : 0.055]} rotation={[0, 0, strawTilt]}>
        <cylinderGeometry args={[0.022, 0.022, height * 0.9, 12]} />
        <meshStandardMaterial color="#fffdf8" roughness={0.35} />
      </mesh>
    </group>
  );
}

function Goblet() {
  const glass = useMemo(
    () =>
      new LatheGeometry(
        [
          new Vector2(0, 0),
          new Vector2(0.28, 0.015),
          new Vector2(0.34, 0.045),
          new Vector2(0.38, 0.16),
          new Vector2(0.45, 0.4),
          new Vector2(0.47, 0.69),
          new Vector2(0.42, 0.98),
          new Vector2(0.33, 1.14),
          new Vector2(0.3, 1.16),
          new Vector2(0.295, 1.1),
          new Vector2(0.36, 0.94),
          new Vector2(0.4, 0.68),
          new Vector2(0.38, 0.43),
          new Vector2(0.3, 0.2),
          new Vector2(0.22, 0.12),
          new Vector2(0, 0.11),
        ],
        64,
      ),
    [],
  );
  const smoothie = useMemo(
    () =>
      new LatheGeometry(
        [
          new Vector2(0, 0.14),
          new Vector2(0.23, 0.14),
          new Vector2(0.31, 0.23),
          new Vector2(0.36, 0.43),
          new Vector2(0.38, 0.64),
          new Vector2(0.35, 0.79),
          new Vector2(0.31, 0.88),
          new Vector2(0, 0.88),
        ],
        56,
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={smoothie}>
        <meshStandardMaterial color="#eb9178" roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.879, 0]}>
        <cylinderGeometry args={[0.31, 0.31, 0.016, 48]} />
        <meshStandardMaterial color="#f3c1a8" roughness={0.8} />
      </mesh>
      <TopDisc name="merengada-top" y={0.889} radius={0.305} roughness={0.8} color="#ffd9cc" />
      <TopSpeckles count={36} y={0.9} radius={0.26} colors={['#f7d1b7', '#cf8067', '#e8a88f']} scale={0.008} centerBias={0.85} />
      <mesh geometry={glass}>
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.14} roughness={0.07} clearcoat={1} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.29, 0.32, 0.065, 56]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.4} roughness={0.08} clearcoat={1} />
      </mesh>
      <mesh position={[-0.3, 0.68, 0.2]} scale={[0.012, 0.43, 0.006]}>
        <sphereGeometry args={[1, 12, 16]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.42} />
      </mesh>
      <mesh position={[0.38, 1.08, 0.1]} rotation={[0.18, 0, -0.38]}>
        <cylinderGeometry args={[0.014, 0.014, 0.67, 10]} />
        <meshStandardMaterial color="#19a7b6" roughness={0.34} />
      </mesh>
      {[
        [0.34, 1.12, 0.12, 0.18],
        [0.5, 1.18, 0.12, -0.14],
        [0.63, 1.08, 0.1, 0.26],
      ].map(([x, y, z, turn], index) => (
        <mesh key={`papaya-${index}`} position={[x!, y!, z!]} rotation={[0.16, turn!, 0.12 + turn!]} castShadow>
          <boxGeometry args={[0.19, 0.17, 0.17]} />
          <meshStandardMaterial color={index === 1 ? '#f59a48' : '#ed7f37'} roughness={0.38} />
        </mesh>
      ))}
    </group>
  );
}

function CheeseShreds({
  count = 110,
  centerY,
  radiusX = 0.52,
  radiusZ = 0.42,
  spreadY = 0.1,
  lengthScale = 1,
  thickScale = 1,
}: {
  count?: number;
  centerY: number;
  radiusX?: number;
  radiusZ?: number;
  spreadY?: number;
  lengthScale?: number;
  thickScale?: number;
}) {
  const ref = useRef<InstancedMesh>(null);
  const strand = useMemo(
    () =>
      new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(0, -0.5, 0),
          new Vector3(0.13, -0.22, 0.02),
          new Vector3(-0.09, 0.12, 0.015),
          new Vector3(0.04, 0.5, 0),
        ]),
        8,
        0.055,
        5,
        false,
      ),
    [],
  );
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    const quaternion = new Quaternion();
    const position = new Vector3();
    const scale = new Vector3();
    const direction = new Vector3();
    let seed = count * 13 + 19;
    const random = () => {
      seed = (seed * 1103515245 + 12345) >>> 0;
      return seed / 4294967296;
    };
    for (let index = 0; index < count; index += 1) {
      const angle = random() * Math.PI * 2;
      const r = Math.sqrt(random());
      const length = (0.06 + random() * 0.075) * lengthScale;
      position.set(
        Math.cos(angle) * r * radiusX,
        centerY + (random() - 0.5) * spreadY,
        Math.sin(angle) * r * radiusZ,
      );
      direction.set(Math.cos(angle + random() * 1.6), (random() - 0.5) * 0.24, Math.sin(angle + random() * 1.6)).normalize();
      quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction);
      scale.set(
        (0.07 + random() * 0.035) * thickScale,
        length,
        (0.07 + random() * 0.035) * thickScale,
      );
      matrix.compose(position, quaternion, scale);
      mesh.setMatrixAt(index, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [centerY, count, lengthScale, radiusX, radiusZ, spreadY, thickScale]);
  return (
    <instancedMesh ref={ref} args={[strand, undefined, count]} castShadow>
      <meshStandardMaterial color="#f9f3e6" roughness={0.72} />
    </instancedMesh>
  );
}

function Plate({
  color = '#f2f0e9',
  radius = 0.94,
  metal = false,
  dark = false,
}: {
  color?: string;
  radius?: number;
  metal?: boolean;
  dark?: boolean;
}) {
  return (
    <group>
      <mesh position={[0, 0.07, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[radius, radius * 0.88, 0.12, 72]} />
        <meshStandardMaterial color={color} metalness={metal ? 0.6 : 0.03} roughness={metal ? 0.48 : 0.25} />
      </mesh>
      <mesh position={[0, 0.135, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 0.91, metal ? 0.052 : 0.035, 10, 72]} />
        <meshStandardMaterial
          color={dark ? '#514840' : metal ? '#c3c7c5' : '#fffdf8'}
          metalness={metal ? 0.66 : 0}
          roughness={metal ? 0.42 : 0.28}
        />
      </mesh>
      <mesh position={[0, 0.133, 0]}>
        <cylinderGeometry args={[radius * 0.69, radius * 0.69, 0.012, 72]} />
        <meshStandardMaterial
          color={dark ? '#332c26' : metal ? '#aaa9a1' : '#f7f5ee'}
          metalness={metal ? 0.5 : 0}
          roughness={0.38}
        />
      </mesh>
    </group>
  );
}

function Bollos() {
  const dough = useMemo(makeLumpyDoughGeometry, []);
  const cheeseBlanket = useMemo(() => makeDomedDisc(0.075, 56), []);
  const cheese = usePhotoTexture('bollos-cheese');
  const positions = [
    [-0.38, 0.3, -0.14, 0.36, 0.21, 0.48],
    [0.35, 0.31, -0.15, 0.38, 0.22, 0.5],
    [-0.35, 0.31, 0.37, 0.38, 0.21, 0.48],
    [0.36, 0.3, 0.36, 0.37, 0.21, 0.48],
  ] as const;
  return (
    <group>
      <Plate radius={1.02} />
      {positions.map(([x, y, z, sx, sy, sz], index) => (
        <mesh
          key={`bollo-${index}`}
          geometry={dough}
          position={[x, y, z]}
          rotation={[0.08, index * 0.7, index % 2 ? 0.12 : -0.08]}
          scale={[sx, sy, sz]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial color="#f3eddd" roughness={0.4} clearcoat={0.3} clearcoatRoughness={0.34} />
        </mesh>
      ))}
      <mesh position={[0.02, 0.185, 0.16]} scale={[0.86, 0.016, 0.62]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 40]} />
        <meshStandardMaterial color="#e7ae31" roughness={0.18} metalness={0.04} />
      </mesh>
      <mesh position={[0.02, 0.205, 0.14]} scale={[0.6, 0.016, 0.44]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 36]} />
        <meshStandardMaterial color="#f3c44e" roughness={0.16} metalness={0.03} />
      </mesh>
      <mesh position={[0.0, 0.158, 0.58]} scale={[0.52, 0.014, 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 36]} />
        <meshStandardMaterial color="#eab430" roughness={0.17} metalness={0.03} />
      </mesh>
      <mesh geometry={cheeseBlanket} position={[0, 0.495, 0.08]} rotation={[0, 0.18, 0]} scale={[0.71, 1, 0.53]} castShadow receiveShadow>
        <meshStandardMaterial map={cheese} color="#f7f0e3" roughness={0.74} />
      </mesh>
      <CheeseShreds count={300} centerY={0.585} radiusX={0.6} radiusZ={0.45} spreadY={0.07} lengthScale={0.95} thickScale={0.82} />
    </group>
  );
}

function PumpkinCake() {
  const crumb = usePhotoTexture('torta-crumb');
  const caramel = usePhotoTexture('torta-caramel');
  const slices = [
    { position: [-0.32, 0.32, -0.18] as const, rotation: [0, -0.08, 0] as const, size: [0.62, 0.38, 0.55] as const, top: caramel },
    { position: [0.32, 0.32, -0.17] as const, rotation: [0, 0.08, 0] as const, size: [0.62, 0.38, 0.55] as const, top: caramel },
    { position: [-0.03, 0.48, 0.24] as const, rotation: [0.34, -0.1, -0.14] as const, size: [0.66, 0.4, 0.57] as const, top: caramel },
  ];
  return (
    <group>
      <Plate color="#342d29" dark />
      {slices.map(({ position, rotation, size, top }, index) => (
        <group key={`cake-${index}`} position={position} rotation={rotation}>
          <mesh position={[0, -size[1] / 2 + 0.012, 0]} castShadow>
            <boxGeometry args={[size[0] + 0.025, 0.024, size[2] + 0.025]} />
            <meshStandardMaterial color="#7d3e1b" roughness={0.74} />
          </mesh>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[size[0], size[1] - 0.012, size[2]]} />
            <meshPhysicalMaterial map={crumb} color="#ffe1a8" roughness={0.44} clearcoat={0.18} clearcoatRoughness={0.35} />
          </mesh>
          <mesh position={[0, size[1] / 2 - 0.032, 0]} castShadow>
            <boxGeometry args={[size[0] + 0.006, 0.028, size[2] + 0.006]} />
            <meshStandardMaterial color="#8f4218" roughness={0.46} />
          </mesh>
          <mesh position={[0, size[1] / 2 + 0.008, 0]} castShadow>
            <boxGeometry args={[size[0] + 0.012, 0.022, size[2] + 0.012]} />
            <meshPhysicalMaterial map={top} color="#ffffff" roughness={0.2} clearcoat={0.85} clearcoatRoughness={0.2} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 10 }, (_, index) => (
        <mesh
          key={`crumb-${index}`}
          position={[-0.68 + (index % 5) * 0.36, 0.17, 0.5 + Math.floor(index / 5) * 0.17]}
          rotation={[index * 0.6, index, 0]}
          scale={[1.2, 0.6, 1]}
        >
          <dodecahedronGeometry args={[0.016 + (index % 3) * 0.006, 0]} />
          <meshStandardMaterial color={index % 2 ? '#e0a530' : '#9b5118'} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function PlantainPlate() {
  const weave = usePhotoTexture('tajadas-weave', { repeat: [4, 4] });
  const plantain = usePhotoTexture('tajadas-plantain');
  const cheese = usePhotoTexture('tajadas-cheese');
  const sliceGeometry = useMemo(() => withTopDownUV(new SphereGeometry(1, 32, 20)), []);
  const cheeseBand = useMemo(() => makeDomedDisc(0.035, 44), []);
  return (
    <group>
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <cylinderGeometry args={[1.16, 1.16, 0.025, 72]} />
        <meshStandardMaterial map={weave} color="#ffffff" roughness={0.96} />
      </mesh>
      <Plate color="#979c9d" radius={0.96} metal />
      {[
        [-0.03, 0.25, -0.06, -0.1, 0.23, 0.065, 0.48],
        [0.005, 0.27, 0.03, 0.02, 0.26, 0.078, 0.56],
      ].map(([x, y, z, turn, sx, sy, sz], index) => (
        <mesh
          key={`plantain-${index}`}
          geometry={sliceGeometry}
          position={[x!, y!, z!]}
          rotation={[0.08, turn!, 0.05]}
          scale={[sx!, sy!, sz!]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial map={plantain} color="#ffffff" roughness={0.3} metalness={0.02} clearcoat={0.24} clearcoatRoughness={0.3} />
        </mesh>
      ))}
      <mesh geometry={cheeseBand} position={[0, 0.35, 0.02]} rotation={[0, -0.08, 0]} scale={[0.25, 1, 0.39]} castShadow>
        <meshStandardMaterial map={cheese} color="#ffffff" roughness={0.76} />
      </mesh>
      <CheeseShreds count={120} centerY={0.39} radiusX={0.26} radiusZ={0.32} spreadY={0.05} lengthScale={0.85} thickScale={0.8} />
    </group>
  );
}

function Cachapa() {
  const topTexture = usePhotoTexture('cachapa-top');
  const pieces = useMemo(
    () => [
      new CylinderGeometry(0.82, 0.8, 0.18, 64, 2, false, Math.PI * 0.16, Math.PI * 1.28),
      new CylinderGeometry(0.62, 0.6, 0.16, 56, 2, false, Math.PI * 1.08, Math.PI * 0.82),
    ],
    [],
  );
  useEffect(() => () => pieces.forEach((piece) => piece.dispose()), [pieces]);
  const cheeseDrops = [
    [0.3, 0.388, 0.34, 0.055],
    [-0.3, 0.458, -0.26, 0.05],
    [0.26, 0.458, -0.3, 0.055],
  ] as const;
  return (
    <group>
      <Plate color="#37332e" radius={1.06} dark />
      {pieces.map((geometry, index) => (
        <mesh
          key={`cachapa-${index}`}
          geometry={geometry}
          position={index === 0 ? [-0.08, 0.29, 0.1] : [0.13, 0.37, -0.32]}
          rotation={[0, index === 0 ? 0.05 : -0.18, index === 0 ? 0.015 : -0.025]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial attach="material-0" color="#e9ba4f" roughness={0.7} />
          <meshStandardMaterial attach="material-1" map={topTexture} color="#ffffff" roughness={0.68} />
          <meshStandardMaterial attach="material-2" color="#c89230" roughness={0.82} />
        </mesh>
      ))}
      {cheeseDrops.map(([x, y, z, size], index) => (
        <mesh key={`melted-cheese-${index}`} position={[x, y, z]} scale={[size, 0.014, size * 0.72]} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
          <meshPhysicalMaterial color="#fbf0d6" roughness={0.34} clearcoat={0.3} />
        </mesh>
      ))}
      <CheeseShreds count={130} centerY={0.445} radiusX={0.42} radiusZ={0.34} spreadY={0.05} lengthScale={0.82} thickScale={0.78} />
    </group>
  );
}

function Arepitas() {
  const crust = usePhotoTexture('arepita-crust');
  const cheese = usePhotoTexture('arepita-cheese');
  const wood = usePhotoTexture('arepita-wood', { repeat: [0.52, 0.72], offset: [0.5, 0.34] });
  const board = useMemo(() => {
    const shape = new Shape();
    const halfWidth = 0.94;
    const halfDepth = 0.66;
    const corner = 0.2;
    shape.moveTo(-halfWidth + corner, -halfDepth);
    shape.lineTo(halfWidth - corner, -halfDepth);
    shape.quadraticCurveTo(halfWidth, -halfDepth, halfWidth, -halfDepth + corner);
    shape.lineTo(halfWidth, halfDepth - corner);
    shape.quadraticCurveTo(halfWidth, halfDepth, halfWidth - corner, halfDepth);
    shape.lineTo(-halfWidth + corner, halfDepth);
    shape.quadraticCurveTo(-halfWidth, halfDepth, -halfWidth, halfDepth - corner);
    shape.lineTo(-halfWidth, -halfDepth + corner);
    shape.quadraticCurveTo(-halfWidth, -halfDepth, -halfWidth + corner, -halfDepth);
    const geometry = new ExtrudeGeometry(shape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.035,
      bevelThickness: 0.025,
      curveSegments: 12,
    });
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }, []);
  const dough = useMemo(() => withTopDownUV(makeLumpyDoughGeometry()), []);
  const fillingGeometry = useMemo(() => makeDomedDisc(0.05, 40), []);
  const undersideGeometry = useMemo(() => makeDomedDisc(0.03, 36), []);
  return (
    <group>
      <mesh geometry={board} position={[0, 0.04, 0]} receiveShadow castShadow>
        <meshStandardMaterial map={wood} color="#8f7b69" roughness={0.9} />
      </mesh>
      <mesh geometry={dough} position={[0.27, 0.32, -0.3]} rotation={[0, 0.5, 0]} scale={[0.48, 0.14, 0.48]} castShadow receiveShadow>
        <meshPhysicalMaterial map={crust} color="#ffffff" roughness={0.42} clearcoat={0.15} />
      </mesh>
      <group position={[-0.25, 0.23, 0.31]} rotation={[0.03, 0.12, -0.04]}>
        <mesh geometry={dough} scale={[0.47, 0.105, 0.39]} castShadow receiveShadow>
          <meshPhysicalMaterial map={crust} color="#ffffff" roughness={0.42} clearcoat={0.15} />
        </mesh>
      </group>
      <mesh geometry={fillingGeometry} position={[-0.25, 0.335, 0.31]} scale={[0.41, 1, 0.33]} castShadow>
        <meshStandardMaterial map={cheese} color="#ffffff" roughness={0.78} />
      </mesh>
      <CheeseShreds count={240} centerY={0.405} radiusX={0.38} radiusZ={0.31} spreadY={0.06} lengthScale={1.05} thickScale={0.95} />
      <group position={[-0.19, 0.56, 0.09]} rotation={[-0.56, -0.08, -0.06]}>
        <mesh geometry={dough} scale={[0.47, 0.115, 0.4]} castShadow receiveShadow>
          <meshPhysicalMaterial map={crust} color="#ffffff" roughness={0.42} clearcoat={0.15} />
        </mesh>
        <mesh geometry={undersideGeometry} position={[0, -0.092, 0]} rotation={[Math.PI, 0, 0]} scale={[0.4, 1, 0.32]}>
          <meshStandardMaterial map={cheese} color="#ffffff" roughness={0.78} />
        </mesh>
      </group>
    </group>
  );
}

function DishContent({ item }: { item: SceneItem }) {
  switch (item.slug) {
    case 'ponche-crema':
      return <Bottle />;
    case 'vitamina-de-mercado':
      return (
        <PlasticCup
          height={1.28}
          drinkTop="#f2dc9a"
          drinkBottom="#e3bd62"
          strawSide={0.15}
          strawTilt={-0.26}
          topTexture="vitamina-top"
          froth
        />
      );
    case 'merengada-de-lechosa':
      return <Goblet />;
    case 'papelon-con-limon':
      return (
        <PlasticCup
          height={1.43}
          drinkTop="#9c4319"
          drinkBottom="#561b10"
          strawSide={0.16}
          strawTilt={-0.28}
          iced
          lime
          strawBack
        />
      );
    case 'chicha-criolla':
      return (
        <PlasticCup
          height={1.65}
          drinkTop="#cc9c55"
          drinkBottom="#9a692e"
          strawSide={-0.16}
          strawTilt={0.24}
          topTexture="chicha-top"
          froth
          cinnamon
          iced
          riceBits
          strawBack
        />
      );
    case 'bollos-con-leche-y-queso':
      return <Bollos />;
    case 'torta-de-auyama':
      return <PumpkinCake />;
    case 'tajadas-con-queso-blanco':
      return <PlantainPlate />;
    case 'cachapa-casera':
      return <Cachapa />;
    case 'arepitas-dulces-con-anis':
      return <Arepitas />;
    default:
      return <PlasticCup height={1.2} drinkTop="#e6c98c" drinkBottom="#c9a15c" strawSide={0.1} />;
  }
}

export function DishModel({
  item,
  position,
  mobile = false,
  active = false,
  reducedMotion = false,
  scale = 1,
  onHover,
  onLeave,
  onClick,
}: DishModelProps) {
  const group = useRef<Group>(null);
  const { gl } = useThree();
  const hovered = useRef(false);
  const groundY = position[1];
  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const selected = mobile && active;
    const targetScale = scale * (selected ? 1.08 : hovered.current ? 1.045 : 1);
    const y = groundY + (selected || hovered.current ? 0.05 : 0);
    if (reducedMotion) {
      node.scale.setScalar(targetScale);
      node.position.y = y;
    } else {
      node.scale.setScalar(MathUtils.damp(node.scale.x, targetScale, 9, delta));
      node.position.y = MathUtils.damp(node.position.y, y, 9, delta);
    }
  });

  const hoverStart = () => {
    hovered.current = true;
    gl.domElement.style.cursor = 'pointer';
    onHover?.();
  };
  const hoverEnd = () => {
    hovered.current = false;
    gl.domElement.style.cursor = 'auto';
    onLeave?.();
  };
  const hitWidth = mobile ? 0.9 : 1.5;

  return (
    <group
      ref={group}
      position={position}
      onPointerOver={(event) => {
        event.stopPropagation();
        hoverStart();
      }}
      onPointerOut={(event) => {
        event.stopPropagation();
        hoverEnd();
      }}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
    >
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[hitWidth, mobile ? 1.9 : 2.05, hitWidth]} />
        <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
      </mesh>
      <DishContent item={item} />
    </group>
  );
}

export default DishModel;

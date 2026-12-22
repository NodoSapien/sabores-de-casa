import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three';
import type { SceneItem } from '../../types/scene';

type PolaroidCardProps = {
  item: SceneItem;
  position: [number, number, number];
  rotation: [number, number, number];
  reducedMotion?: boolean;
  floatPhase?: number;
  active?: boolean;
  onClick?: () => void;
  onHover?: () => void;
  onLeave?: () => void;
};

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function fitTitle(context: CanvasRenderingContext2D, title: string, maxWidth: number) {
  const words = title.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  if (lines.length > 2) {
    lines.length = 2;
    while (context.measureText(`${lines[1]}…`).width > maxWidth && lines[1].length > 2) {
      lines[1] = lines[1].slice(0, -1);
    }
    lines[1] = `${lines[1]}…`;
  }
  return lines;
}

function drawCardTexture(canvas: HTMLCanvasElement, item: SceneItem, image?: HTMLImageElement) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const width = canvas.width;
  const height = canvas.height;
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#F7EFE2';
  drawRoundedRect(context, 0, 0, width, height, 28);
  context.fill();

  const photo = { x: 22, y: 22, width: 596, height: 745 };
  if (image?.complete && image.naturalWidth > 0) {
    context.save();
    drawRoundedRect(context, photo.x, photo.y, photo.width, photo.height, 12);
    context.clip();
    const scale = Math.max(photo.width / image.naturalWidth, photo.height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    context.drawImage(
      image,
      photo.x + (photo.width - drawWidth) / 2,
      photo.y + (photo.height - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );
    context.restore();
  } else {
    context.fillStyle = '#e6d8c5';
    drawRoundedRect(context, photo.x, photo.y, photo.width, photo.height, 12);
    context.fill();
    context.fillStyle = '#b79d83';
    context.font = '500 24px system-ui, sans-serif';
    context.textAlign = 'center';
    context.fillText('Una receta de casa', width / 2, photo.y + photo.height / 2);
  }

  context.textAlign = 'left';
  context.fillStyle = '#a64b2b';
  context.font = '600 26px "Inter Variable", Inter, system-ui, sans-serif';
  context.fillText(
    `${String(item.order).padStart(2, '0')} · ${item.kind === 'bebida' ? 'BEBIDA' : 'PLATO'}`,
    28,
    822,
  );

  const fontsReady = document.fonts?.check('44px "Fraunces Variable"') ?? false;
  context.fillStyle = '#38271d';
  context.font = `560 44px ${fontsReady ? '"Fraunces Variable"' : 'Georgia'}, serif`;
  const lines = fitTitle(context, item.title, 586);
  lines.forEach((line, index) => context.fillText(line, 28, 882 + index * 48));
}

function useCardTexture(item: SceneItem) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 960;
    drawCardTexture(canvas, item);
    const nextTexture = new CanvasTexture(canvas);
    nextTexture.colorSpace = SRGBColorSpace;
    nextTexture.anisotropy = 8;
    setTexture(nextTexture);

    const image = new Image();
    let disposed = false;
    image.onload = () => {
      if (disposed) return;
      drawCardTexture(canvas, item, image);
      nextTexture.needsUpdate = true;
    };
    image.onerror = () => {
      // The title and paper remain a useful local fallback if an image is unavailable.
      if (!disposed) nextTexture.needsUpdate = true;
    };
    image.src = item.image;

    // Redibuja cuando las fuentes variables del sitio terminan de cargar.
    const fonts = document.fonts;
    let cancelled = false;
    if (fonts) {
      void fonts.ready.then(() => {
        if (cancelled || disposed) return;
        drawCardTexture(canvas, item, image.complete && image.naturalWidth > 0 ? image : undefined);
        nextTexture.needsUpdate = true;
      });
    }

    return () => {
      cancelled = true;
      disposed = true;
      image.onload = null;
      image.onerror = null;
      nextTexture.dispose();
    };
  }, [item.image, item.kind, item.order, item.title]);

  return texture;
}

export function PolaroidCard({
  item,
  position,
  rotation,
  reducedMotion = false,
  floatPhase = 0,
  active = false,
  onClick,
  onHover,
  onLeave,
}: PolaroidCardProps) {
  const groupRef = useRef<import('three').Group>(null);
  const texture = useCardTexture(item);
  const { gl } = useThree();
  const [isHovered, setIsHovered] = useState(false);
  const baseY = position[1];

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const hoverScale = active ? 1.05 : isHovered ? 1.06 : 1;
    const float = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.7 + floatPhase) * 0.024;
    const hoverLift = active ? 0.08 : isHovered ? 0.07 : 0;
    if (reducedMotion) {
      group.scale.setScalar(hoverScale);
      group.position.y = baseY + hoverLift;
      return;
    }
    group.scale.x = MathUtils.damp(group.scale.x, hoverScale, 7, delta);
    group.scale.y = MathUtils.damp(group.scale.y, hoverScale, 7, delta);
    group.scale.z = MathUtils.damp(group.scale.z, hoverScale, 7, delta);
    group.position.y = MathUtils.damp(group.position.y, baseY + float + hoverLift, 5, delta);
  });

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      onPointerOver={(event) => {
        event.stopPropagation();
        setIsHovered(true);
        gl.domElement.style.cursor = 'pointer';
        onHover?.();
      }}
      onPointerOut={() => {
        setIsHovered(false);
        gl.domElement.style.cursor = 'auto';
        onLeave?.();
      }}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
    >
      <mesh position={[0, 0, -0.032]} castShadow receiveShadow>
        <boxGeometry args={[1.42, 2.13, 0.06]} />
        <meshStandardMaterial color="#e7d8c4" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0, 0.003]} castShadow>
        <planeGeometry args={[1.42, 2.13]} />
        <meshStandardMaterial map={texture ?? undefined} color="#ffffff" roughness={0.82} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default PolaroidCard;

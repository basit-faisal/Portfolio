/**
 * The desk the computer stands on, plus the floor under it and the clutter on
 * top of it.
 *
 * The shapes themselves live in deskLayout as plain data. This file only turns
 * that data into meshes and adds the one thing data cannot describe: the lamp
 * actually emitting light.
 *
 * Geometries and materials are cached by value, so the ~60 parts collapse onto
 * a couple of dozen of each, and both are disposed when the scene unmounts —
 * the stage is torn down after the fly-in, so leaking here would leak on every
 * visit.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createNotepadCanvas, ensureHandFont } from '../notepadInk';
import { WOBBLE_SECONDS, wobblePose, type WobbleId } from './wobble';
import {
  DESK_PARTS,
  FLOOR_Y,
  LAMP_BULB,
  PROPS,
  type Part,
  type Shape
} from './deskLayout';

const buildGeometry = (shape: Shape): THREE.BufferGeometry => {
  switch (shape.kind) {
    case 'box':
      return new THREE.BoxGeometry(...shape.size);
    case 'cylinder':
      return new THREE.CylinderGeometry(shape.top, shape.bottom, shape.height, shape.sides ?? 12);
    case 'sphere': {
      const sides = shape.sides ?? 12;
      return new THREE.SphereGeometry(shape.radius, sides, Math.max(3, Math.round(sides / 2)));
    }
    case 'ring':
      return new THREE.TorusGeometry(shape.radius, shape.tube, shape.sides ?? 6, 12);
  }
};

/** Longest edge of a part, used to keep pen nibs and duck eyes out of the shadow pass. */
const span = (shape: Shape): number => {
  switch (shape.kind) {
    case 'box':
      return Math.max(...shape.size);
    case 'cylinder':
      return Math.max(shape.height, shape.top * 2, shape.bottom * 2);
    case 'sphere':
      return shape.radius * 2;
    case 'ring':
      return (shape.radius + shape.tube) * 2;
  }
};

const wobble = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 48271) % 0x7fffffff;
    return state / 0x7fffffff;
  };
};

/** Yellow sticky for the front of the book stack. Same ink and yellow as the bezel note. */
const createBookNoteCanvas = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not draw the book note');

  ctx.fillStyle = '#f2d24b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const label = 'books to read';
  const family = '"Note Hand", "Segoe Script", "Bradley Hand", cursive';
  const glyphs = Array.from(label);
  const rand = wobble(23);

  const widthAt = (size: number) => {
    ctx.font = `560 ${size}px ${family}`;
    return glyphs.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0);
  };

  let fontSize = 120;
  for (let size = 80; size <= 220; size += 2) {
    if (widthAt(size) > canvas.width * 0.86) break;
    fontSize = size;
  }

  ctx.font = `560 ${fontSize}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#243044';

  const gaps = glyphs.map((ch) => ctx.measureText(ch).width * (ch === ' ' ? 1.05 : 0.96));
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  let x = (canvas.width - total) / 2;

  glyphs.forEach((ch, index) => {
    const gap = gaps[index];
    ctx.save();
    ctx.translate(x + gap / 2, canvas.height / 2 + (rand() - 0.5) * fontSize * 0.08);
    ctx.rotate((rand() - 0.5) * 0.08);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    x += gap;
  });

  return canvas;
};

const useDressing = () => {
  const cache = useMemo(() => {
    const geometries = new Map<string, THREE.BufferGeometry>();
    const materials = new Map<string, THREE.MeshStandardMaterial>();

    const geometry = (shape: Shape) => {
      const key = JSON.stringify(shape);
      const existing = geometries.get(key);
      if (existing) return existing;

      const created = buildGeometry(shape);
      geometries.set(key, created);
      return created;
    };

    const material = (part: Part) => {
      const roughness = part.roughness ?? 0.7;
      const metalness = part.metalness ?? 0;
      const emissiveIntensity = part.emissiveIntensity ?? 0;
      const key = `${part.colour}|${roughness}|${metalness}|${part.emissive ?? ''}|${emissiveIntensity}`;

      const existing = materials.get(key);
      if (existing) return existing;

      const created = new THREE.MeshStandardMaterial({
        color: part.colour,
        roughness,
        metalness,
        // Flat shading to sit alongside the model, which is flat-shaded too.
        flatShading: true,
        ...(part.emissive ? { emissive: part.emissive, emissiveIntensity } : {})
      });
      materials.set(key, created);
      return created;
    };

    return { geometry, material, geometries, materials };
  }, []);

  useEffect(
    () => () => {
      cache.geometries.forEach((entry) => entry.dispose());
      cache.materials.forEach((entry) => entry.dispose());
    },
    [cache]
  );

  return cache;
};

const WOBBLY = new Set<WobbleId>(['duck', 'plant', 'mug', 'floppies']);

type WobbleGroupProps = {
  id: WobbleId;
  enabled: boolean;
  children: ReactNode;
};

/** Plays that object's own click motion around the point where it meets the desk. */
const WobbleGroup = ({ id, enabled, children }: WobbleGroupProps) => {
  const ref = useRef<THREE.Group>(null);
  const start = useRef(-1);
  const now = useRef(0);

  useFrame(({ clock }) => {
    now.current = clock.elapsedTime;
    const group = ref.current;
    if (!group || start.current < 0) return;

    const t = clock.elapsedTime - start.current;
    if (t >= WOBBLE_SECONDS[id]) {
      group.position.set(0, 0, 0);
      group.rotation.set(0, 0, 0);
      start.current = -1;
      return;
    }

    const pose = wobblePose(id, t);
    group.position.set(pose.x, pose.y, pose.z);
    group.rotation.set(pose.rx, pose.ry, pose.rz);
  });

  return (
    <group
      ref={ref}
      onClick={
        enabled
          ? (event) => {
              event.stopPropagation();
              start.current = now.current;
            }
          : undefined
      }
      onPointerOver={
        enabled
          ? (event) => {
              event.stopPropagation();
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        enabled
          ? () => {
              document.body.style.cursor = 'auto';
            }
          : undefined
      }
    >
      {children}
    </group>
  );
};

type DeskProps = {
  /** Opens the stack. Absent while the camera is moving. */
  onInspectBooks?: () => void;
  /** Opens the pad. Absent while the camera is moving. */
  onInspectNotepad?: () => void;
  /** Clicks rock the loose objects. Off while the camera is moving. */
  interactive?: boolean;
};

const Desk = ({ onInspectBooks, onInspectNotepad, interactive = false }: DeskProps) => {
  const { geometry, material } = useDressing();
  const [pageMap, setPageMap] = useState<THREE.CanvasTexture | null>(null);
  const [bookNote, setBookNote] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    let alive = true;
    const owned: THREE.CanvasTexture[] = [];

    const publish = () => {
      const make = (canvas: HTMLCanvasElement) => {
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        texture.needsUpdate = true;
        owned.push(texture);
        return texture;
      };

      const page = make(createNotepadCanvas());
      const note = make(createBookNoteCanvas());
      if (!alive) {
        owned.forEach((map) => map.dispose());
        return;
      }
      setPageMap(page);
      setBookNote(note);
    };

    if (document.fonts.check('80px "Note Hand"')) publish();
    else ensureHandFont().then(publish).catch(publish);

    return () => {
      alive = false;
      owned.forEach((map) => map.dispose());
    };
  }, []);

  // The spotlight needs something in the scene graph to aim at; this is where
  // the shade actually points once the lamp is placed and turned.
  const lampTarget = useMemo(() => new THREE.Object3D(), []);

  const renderPart = (part: Part, index: number) => (
    <mesh
      key={index}
      geometry={geometry(part.shape)}
      material={material(part)}
      position={part.position}
      rotation={part.rotation}
      scale={part.scale}
      castShadow={span(part.shape) > 0.06}
      receiveShadow
      // Geometry and material are shared between parts, so they must outlive
      // any single mesh. The cache above owns them and disposes them itself.
      dispose={null}
    />
  );

  return (
    <group>
      {/* Room floor. Large enough that the fog closes it out rather than an edge. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#171319" roughness={1} metalness={0} />
      </mesh>

      {DESK_PARTS.map(renderPart)}

      {PROPS.map((prop) => {
        const open =
          prop.id === 'books' ? onInspectBooks : prop.id === 'notepad' ? onInspectNotepad : undefined;
        const wobbly = WOBBLY.has(prop.id as WobbleId);
        const parts = (
          <>
            {prop.parts.map(renderPart)}
            {prop.id === 'books' && bookNote && (
              // Flat on the top cover. The stack's top is y = 0.172; this sits
              // just above it, inside the cover, so it reads as stuck on top.
              <mesh position={[0, 0.176, 0]} rotation={[-Math.PI / 2, 0.05, 0]} receiveShadow>
                <planeGeometry args={[0.26, 0.14]} />
                <meshStandardMaterial map={bookNote} roughness={0.95} side={THREE.DoubleSide} />
              </mesh>
            )}
            {prop.id === 'notepad' && pageMap && (
              <mesh position={[0, 0.0292, 0.002]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[0.276, 0.31]} />
                <meshStandardMaterial map={pageMap} roughness={0.96} />
              </mesh>
            )}
          </>
        );

        return (
          <group
            key={prop.id}
            position={prop.position}
            rotation={[0, prop.rotationY ?? 0, 0]}
            onClick={
              open
                ? (event) => {
                    event.stopPropagation();
                    open();
                  }
                : undefined
            }
            onPointerOver={
              open
                ? (event) => {
                    event.stopPropagation();
                    document.body.style.cursor = 'pointer';
                  }
                : undefined
            }
            onPointerOut={
              open
                ? () => {
                    document.body.style.cursor = 'auto';
                  }
                : undefined
            }
          >
            {wobbly ? (
              <WobbleGroup id={prop.id as WobbleId} enabled={interactive}>
                {parts}
              </WobbleGroup>
            ) : (
              parts
            )}
          </group>
        );
      })}

      <primitive object={lampTarget} position={[-0.7, 0, 0.35]} />

      {/* Warm pool on the desk, to play against the screen's blue. Neither of
          these casts shadows: one shadow map for the room is enough, and the
          scene still has to hold up on a phone. */}
      <spotLight
        position={LAMP_BULB}
        target={lampTarget}
        color="#ffc98a"
        intensity={7}
        angle={0.62}
        penumbra={0.85}
        distance={4.5}
        decay={2}
      />
      {/* Spill, so the shade and the lamp's own arm are not lit from nowhere. */}
      <pointLight position={LAMP_BULB} color="#ffbe7a" intensity={0.55} distance={1.6} decay={2} />
    </group>
  );
};

export default Desk;

/**
 * The Gateway 2000 model plus our own screen surface.
 *
 * The .glb's screen is a flat-coloured quad whose UVs we don't control, so we
 * hide it and lay our own plane over the glass using the measured transform in
 * sceneConstants. That keeps the boot texture mapped predictably.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { SectionId } from '../data/sections';
import {
  MODEL_URL,
  MODEL_SCALE,
  SCREEN_CENTER,
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  SCREEN_NORMAL,
  SCREEN_OFFSET,
  SCREEN_TILT,
  SCREEN_BULGE,
  SCREEN_MATERIALS,
  SCREEN_REFRESH_HZ
} from './sceneConstants';
import { BEZEL_FRONT, BEZEL_NOTES } from './deskLayout';
import { createScreenCanvas, drawScreenFrame, hitTestScreen } from './bootScreen';
import { createCurvedScreenGeometry } from './screenGeometry';
import { WOBBLE_SECONDS, wobblePose } from './wobble';
import handUrl from '../assets/fonts/Caveat.ttf';

type ComputerProps = {
  /** Seconds since power-on, driving the boot animation. */
  bootStart: number;
  /** Called with the icon clicked, or null for anywhere else on the glass. */
  onActivate: (section: SectionId | null) => void;
  interactive: boolean;
};

const HAND_FAMILY = 'Note Hand';

/** Same scrawl every visit, so the note does not reshuffle itself. */
const wobble = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 48271) % 0x7fffffff;
    return state / 0x7fffffff;
  };
};

const loadHandFont = async () => {
  const probe = `80px "${HAND_FAMILY}"`;
  if (document.fonts.check(probe)) return;
  const face = new FontFace(HAND_FAMILY, `url(${handUrl})`, { weight: '400 700' });
  await face.load();
  document.fonts.add(face);
};

/**
 * One line, fitted to the banner, then shaken per letter. A single fillText
 * call stays on a ruler; the wobble is what makes it look written.
 */
const stickyLabelTexture = (label: string, colour: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 210;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not draw the bezel note');

  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const family = `"${HAND_FAMILY}", "Segoe Script", "Bradley Hand", cursive`;
  const glyphs = Array.from(label);
  const rand = wobble(19);
  const maxWidth = canvas.width * 0.9;

  const widthAt = (size: number) => {
    ctx.font = `560 ${size}px ${family}`;
    return glyphs.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0);
  };

  let fontSize = 64;
  for (let size = 70; size <= 180; size += 2) {
    if (widthAt(size) > maxWidth) break;
    fontSize = size;
  }

  ctx.font = `560 ${fontSize}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#243044';

  const widths = glyphs.map((ch) => ctx.measureText(ch).width);
  const gaps = widths.map((w, i) => w * (glyphs[i] === ' ' ? 0.72 : 0.94 + rand() * 0.1));
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  let x = (canvas.width - total) / 2;

  glyphs.forEach((ch, index) => {
    const gap = gaps[index];
    ctx.save();
    ctx.translate(x + gap / 2, canvas.height / 2 + (rand() - 0.5) * fontSize * 0.14);
    ctx.rotate((rand() - 0.5) * 0.14);
    ctx.scale(0.92 + rand() * 0.14, 0.94 + rand() * 0.1);
    ctx.globalAlpha = 0.82 + rand() * 0.18;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    x += gap;
  });

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
};

const Computer = ({ bootStart, onActivate, interactive }: ComputerProps) => {
  const { scene } = useGLTF(MODEL_URL);
  const glowRef = useRef<THREE.PointLight>(null);
  const [hovered, setHovered] = useState<SectionId | null>(null);

  // One instance per mount; the model is only ever shown once.
  const model = useMemo(() => scene.clone(true), [scene]);

  const { ctx, texture } = useMemo(() => {
    const element = createScreenCanvas();
    const context = element.getContext('2d')!;
    const map = new THREE.CanvasTexture(element);
    map.colorSpace = THREE.SRGBColorSpace;
    map.minFilter = THREE.LinearFilter;
    map.generateMipmaps = false;
    return { ctx: context, texture: map };
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  const [bezelLabels, setBezelLabels] = useState<Map<string, THREE.CanvasTexture>>(
    () => new Map()
  );

  // One owner for the texture. A second effect that disposed whatever was in
  // state ran again on the way back from the desktop (the font is cached, so
  // the draw finishes during the mount) and deleted the texture the material
  // was still sampling, which is why the note came back white.
  useEffect(() => {
    let alive = true;
    const owned: THREE.CanvasTexture[] = [];

    const publish = () => {
      const maps = new Map<string, THREE.CanvasTexture>();
      BEZEL_NOTES.forEach((note) => {
        if (!note.label) return;
        const map = stickyLabelTexture(note.label, note.colour);
        owned.push(map);
        maps.set(note.label, map);
      });
      if (!alive) {
        owned.forEach((map) => map.dispose());
        return;
      }
      setBezelLabels(maps);
    };

    if (document.fonts.check(`80px "${HAND_FAMILY}"`)) {
      publish();
    } else {
      loadHandFont().then(publish).catch(publish);
    }

    return () => {
      alive = false;
      owned.forEach((map) => map.dispose());
    };
  }, []);

  const screenGeometry = useMemo(
    () => createCurvedScreenGeometry(SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_BULGE),
    []
  );

  useEffect(() => () => screenGeometry.dispose(), [screenGeometry]);

  // Hide the baked-in screen so only our overlay shows through the bezel.
  useEffect(() => {
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;

      const material = mesh.material as THREE.Material | THREE.Material[];
      const names = Array.isArray(material)
        ? material.map((m) => m.name)
        : [material.name];

      if (names.some((name) => SCREEN_MATERIALS.includes(name))) {
        mesh.visible = false;
        return;
      }

      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
  }, [model]);

  const lastDrawn = useRef(-Infinity);
  const mouseRef = useRef<THREE.Object3D | null>(null);
  const mousePivot = useRef(new THREE.Vector3());
  const mouseShift = useRef(new THREE.Vector3());
  const mouseWobble = useRef(-1);
  const frameTime = useRef(0);

  useEffect(() => {
    const mouse = model.getObjectByName('mouse');
    mouseRef.current = mouse ?? null;
    const geometry = (mouse as THREE.Mesh | null)?.geometry;
    if (!geometry) return;
    geometry.computeBoundingBox();
    geometry.boundingBox?.getCenter(mousePivot.current);
  }, [model]);

  useFrame(({ clock }) => {
    frameTime.current = clock.elapsedTime;

    const mouse = mouseRef.current;
    if (mouse && mouseWobble.current >= 0) {
      const t = clock.elapsedTime - mouseWobble.current;
      if (t >= WOBBLE_SECONDS.mouse) {
        mouse.rotation.set(0, 0, 0);
        mouse.position.set(0, 0, 0);
        mouseWobble.current = -1;
      } else {
        // Authored around the model origin, so the yaw has to orbit the
        // mouse's own centre or a click would fling it across the desk.
        // The pose slide is the nudge along the pad, on top of that.
        const pose = wobblePose('mouse', t);
        mouse.rotation.set(pose.rx, pose.ry, pose.rz);
        mouseShift.current.copy(mousePivot.current).applyQuaternion(mouse.quaternion);
        mouse.position.copy(mousePivot.current).sub(mouseShift.current);
        mouse.position.x += pose.x;
        mouse.position.z += pose.z;
      }
    }

    const elapsed = clock.getElapsedTime() - bootStart;
    if (elapsed < 0) return;

    // The screen is the room's main light source, so let it flicker as it
    // warms up. Cheap, so it runs every frame.
    if (glowRef.current) {
      const warmup = Math.min(1, elapsed / 1.6);
      glowRef.current.intensity = warmup * (1.5 + Math.sin(elapsed * 11) * 0.12);
    }

    if (elapsed - lastDrawn.current < 1 / SCREEN_REFRESH_HZ) return;
    lastDrawn.current = elapsed;

    drawScreenFrame(ctx, elapsed, { hovered });
    texture.needsUpdate = true;
  });

  const overlayPosition: [number, number, number] = [
    SCREEN_CENTER[0] + SCREEN_NORMAL[0] * SCREEN_OFFSET,
    SCREEN_CENTER[1] + SCREEN_NORMAL[1] * SCREEN_OFFSET,
    SCREEN_CENTER[2] + SCREEN_NORMAL[2] * SCREEN_OFFSET
  ];

  return (
    <group>
      <primitive
        object={model}
        scale={MODEL_SCALE}
        onClick={(event: ThreeEvent<MouseEvent>) => {
          if (!interactive || event.object.name !== 'mouse') return;
          event.stopPropagation();
          mouseWobble.current = frameTime.current;
        }}
        onPointerOver={(event: ThreeEvent<PointerEvent>) => {
          if (!interactive || event.object.name !== 'mouse') return;
          event.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(event: ThreeEvent<PointerEvent>) => {
          if (event.object.name !== 'mouse') return;
          document.body.style.cursor = 'auto';
        }}
      />

      <mesh
        position={overlayPosition}
        rotation={[SCREEN_TILT, 0, 0]}
        onClick={(event: ThreeEvent<MouseEvent>) => {
          event.stopPropagation();
          if (!interactive || !event.uv) return;
          onActivate(hitTestScreen(event.uv.x, event.uv.y));
        }}
        onPointerMove={(event: ThreeEvent<PointerEvent>) => {
          if (!interactive || !event.uv) return;
          setHovered(hitTestScreen(event.uv.x, event.uv.y));
        }}
        onPointerOver={() => {
          if (interactive) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          setHovered(null);
        }}
        geometry={screenGeometry}
      >
        {/* Unlit and untonemapped so the phosphor keeps its own brightness
            and reads as an emitter for the bloom pass. */}
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>

      {/* Sticky notes on the bezel. Same tilted frame as the glass, so they
          lie on the case rather than hovering in front of it. */}
      <group position={SCREEN_CENTER} rotation={[SCREEN_TILT, 0, 0]}>
        {BEZEL_NOTES.map((note) => {
          const label = note.label ? bezelLabels.get(note.label) : undefined;
          const width = note.width ?? note.size;

          return (
            <mesh
              key={note.label ?? `${note.offset[0]}-${note.offset[1]}`}
              position={[note.offset[0], note.offset[1], BEZEL_FRONT + 0.0025]}
              rotation={[0, 0, note.roll]}
              castShadow
            >
              {note.width ? (
                <planeGeometry args={[width, note.size]} />
              ) : (
                <boxGeometry args={[note.size, note.size, 0.005]} />
              )}
              {label ? (
                // Unlit, so the screen glow cannot blow the handwriting out.
                <meshBasicMaterial map={label} toneMapped={false} />
              ) : (
                <meshStandardMaterial color={note.colour} roughness={0.95} flatShading />
              )}
            </mesh>
          );
        })}
      </group>

      {/* Spill from the screen onto the beige case. */}
      <pointLight
        ref={glowRef}
        position={[SCREEN_CENTER[0], SCREEN_CENTER[1], SCREEN_CENTER[2] + 0.35]}
        color="#9fd8ff"
        intensity={0}
        distance={3}
        decay={2}
      />
    </group>
  );
};

useGLTF.preload(MODEL_URL);

export default Computer;

/**
 * The cabin the existing desk sits in.
 *
 * Added around the measured footprint. The computer, desk, lamp, and clutter
 * are untouched: the back wall is behind the desk's rear edge (z ≈ −0.64),
 * and the side walls stand outside x = ±1.7. Notes are pinned to that back
 * wall, in the band the resting camera sees above and beside the monitor.
 */
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { loadDegreeCanvas } from '../degreeInk';
import { FLOOR_Y } from './deskLayout';
import { createOfficeCanvases, type PaperKey } from './officePapers';

const WALL = '#d2cbc0';
const TRIM = '#6d665c';
const CARPET = '#4a433c';
const CORK = '#a87445';

/** Front face of the back wall. Desk rear edge is z ≈ −0.64. */
const WALL_Z = -0.8;
const WALL_THICKNESS = 0.06;
const ROOM_LEFT = -2.9;
const ROOM_RIGHT = 2.5;
const ROOM_FRONT = 1.55;
const CEILING_Y = 2.05;

type Note = {
  key: PaperKey;
  position: [number, number, number];
  size: [number, number];
  roll: number;
  pin: string;
};

/** In front of the cork. The board is 0.018 thick and centered 0.006 off the wall. */
const NOTE_Z = WALL_Z + 0.028;

const NOTES: Note[] = [
  // Open cork to the left of the CRT. The case hides anything centered behind it.
  { key: 'poster', position: [-1.28, 1.28, NOTE_Z], size: [0.92, 0.52], roll: 0.008, pin: '#b43333' },
  // Above the glass, clear of the bezel notes.
  { key: 'density', position: [0.06, 1.38, NOTE_Z + 0.004], size: [0.5, 0.38], roll: -0.012, pin: '#1d4e89' },
  // The cork gap between the pricing sheet and the density chart.
  { key: 'sharpe', position: [-0.5, 1.2, NOTE_Z + 0.008], size: [0.3, 0.4], roll: -0.02, pin: '#b43333' },
  { key: 'pipeline', position: [0.38, 1.02, NOTE_Z + 0.002], size: [0.36, 0.28], roll: -0.02, pin: '#2f6b32' },
  { key: 'greeks', position: [-1.58, 0.78, NOTE_Z + 0.004], size: [0.4, 0.28], roll: 0.025, pin: '#2c3d6e' }
];

type OfficeProps = {
  /** A pinned sheet was clicked, while the camera is still at rest. */
  onInspectNote?: (key: PaperKey) => void;
  /** The degree on the open wall was clicked, while the camera is still at rest. */
  onInspectDegree?: () => void;
};

const Office = ({ onInspectNote, onInspectDegree }: OfficeProps) => {
  const papers = useMemo(() => {
    const canvases = createOfficeCanvases();
    return Object.fromEntries(
      (Object.entries(canvases) as [PaperKey, HTMLCanvasElement][]).map(([key, canvas]) => {
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        texture.needsUpdate = true;
        return [key, texture];
      })
    ) as Record<PaperKey, THREE.CanvasTexture>;
  }, []);

  const [degreeMap, setDegreeMap] = useState<THREE.CanvasTexture | null>(null);

  useEffect(
    () => () => {
      Object.values(papers).forEach((texture) => texture.dispose());
    },
    [papers]
  );

  useEffect(() => {
    let alive = true;
    const owned: THREE.CanvasTexture[] = [];

    loadDegreeCanvas().then((canvas) => {
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      texture.needsUpdate = true;
      owned.push(texture);
      if (!alive) {
        texture.dispose();
        return;
      }
      setDegreeMap(texture);
    });

    return () => {
      alive = false;
      owned.forEach((texture) => texture.dispose());
    };
  }, []);

  const wallHeight = CEILING_Y - FLOOR_Y;
  const wallCenterY = (CEILING_Y + FLOOR_Y) / 2;
  const roomWidth = ROOM_RIGHT - ROOM_LEFT;
  const roomDepth = ROOM_FRONT - WALL_Z;

  return (
    <group>
      {/* Carpet on top of the existing floor, inside the cabin only. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.008, 0.2]} receiveShadow>
        <planeGeometry args={[roomWidth - 0.2, roomDepth - 0.3]} />
        <meshStandardMaterial color={CARPET} roughness={1} metalness={0} />
      </mesh>

      {/* Back wall, the surface the camera's black background was. */}
      <mesh position={[(ROOM_LEFT + ROOM_RIGHT) / 2, wallCenterY, WALL_Z - WALL_THICKNESS / 2]} receiveShadow>
        <boxGeometry args={[roomWidth, wallHeight, WALL_THICKNESS]} />
        <meshStandardMaterial color={WALL} roughness={0.94} metalness={0} />
      </mesh>

      {/* Side walls. Open toward the camera so the desk stays the subject. */}
      {[ROOM_LEFT, ROOM_RIGHT].map((x) => (
        <mesh key={x} position={[x, wallCenterY, (WALL_Z + ROOM_FRONT) / 2]} receiveShadow>
          <boxGeometry args={[WALL_THICKNESS, wallHeight, roomDepth]} />
          <meshStandardMaterial color={WALL} roughness={0.94} metalness={0} />
        </mesh>
      ))}

      <mesh position={[(ROOM_LEFT + ROOM_RIGHT) / 2, CEILING_Y, (WALL_Z + ROOM_FRONT) / 2]}>
        <boxGeometry args={[roomWidth, 0.05, roomDepth]} />
        <meshStandardMaterial color="#c4beb4" roughness={0.96} metalness={0} />
      </mesh>

      {/* Baseboard, so the wall meets the floor as trim rather than a cut. */}
      <mesh position={[(ROOM_LEFT + ROOM_RIGHT) / 2, FLOOR_Y + 0.07, WALL_Z + 0.012]}>
        <boxGeometry args={[roomWidth - 0.12, 0.1, 0.025]} />
        <meshStandardMaterial color={TRIM} roughness={0.7} metalness={0} />
      </mesh>

      {/* Cork strip the printouts are pinned to. */}
      <mesh position={[-0.55, 1.12, WALL_Z + 0.006]} receiveShadow>
        <boxGeometry args={[2.55, 0.95, 0.018]} />
        <meshStandardMaterial color={CORK} roughness={0.98} metalness={0} />
      </mesh>

      {NOTES.map((note) => (
        <group
          key={note.key}
          position={note.position}
          rotation={[0, 0, note.roll]}
          onClick={
            onInspectNote
              ? (event) => {
                  event.stopPropagation();
                  onInspectNote(note.key);
                }
              : undefined
          }
          onPointerOver={
            onInspectNote
              ? (event) => {
                  event.stopPropagation();
                  document.body.style.cursor = 'pointer';
                }
              : undefined
          }
          onPointerOut={
            onInspectNote
              ? () => {
                  document.body.style.cursor = 'auto';
                }
              : undefined
          }
        >
          <mesh>
            <planeGeometry args={note.size} />
            <meshStandardMaterial map={papers[note.key]} roughness={0.92} metalness={0} />
          </mesh>
          <mesh position={[0, note.size[1] / 2 - 0.025, 0.008]}>
            <sphereGeometry args={[0.014, 10, 8]} />
            <meshStandardMaterial color={note.pin} roughness={0.45} metalness={0.05} />
          </mesh>
        </group>
      ))}

      {degreeMap && (
        <group
          position={[1.12, 1.22, WALL_Z + 0.012]}
          rotation={[0, 0, -0.03]}
          onClick={
            onInspectDegree
              ? (event) => {
                  event.stopPropagation();
                  onInspectDegree();
                }
              : undefined
          }
          onPointerOver={
            onInspectDegree
              ? (event) => {
                  event.stopPropagation();
                  document.body.style.cursor = 'pointer';
                }
              : undefined
          }
          onPointerOut={
            onInspectDegree
              ? () => {
                  document.body.style.cursor = 'auto';
                }
              : undefined
          }
        >
          <mesh>
            <planeGeometry args={[0.4, 0.544]} />
            <meshStandardMaterial map={degreeMap} roughness={0.9} metalness={0} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export default Office;

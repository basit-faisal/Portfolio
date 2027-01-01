/**
 * The 3D landing scene: a Gateway 2000 on a desk in a small office, lit mostly
 * by its own screen. Lazy-loaded so the three.js bundle never blocks the DOM
 * portfolio.
 */
import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import Computer from './Computer';
import Desk from './Desk';
import Office from './Office';
import CameraRig, { type CameraPhase } from './CameraRig';
import { CAMERA_FOV, IDLE_CAMERA } from './sceneConstants';
import { BOOT_DURATION } from './bootScreen';
import type { SectionId } from '../data/sections';
import type { PaperKey } from './officePapers';

type CRTStageProps = {
  phase: CameraPhase;
  onActivate: (section: SectionId | null) => void;
  onArrive: () => void;
  onReturn: () => void;
  reducedMotion: boolean;
  /** Skip the BIOS POST, for when the user powers back out to the scene. */
  skipBoot: boolean;
  /** The desk stack was clicked, while the camera is still at rest. */
  onInspectBooks?: () => void;
  /** A note on the cork was clicked, while the camera is still at rest. */
  onInspectNote?: (key: PaperKey) => void;
  /** The desk pad was clicked, while the camera is still at rest. */
  onInspectNotepad?: () => void;
  /** The degree on the wall was clicked, while the camera is still at rest. */
  onInspectDegree?: () => void;
};

const CRTStage = ({
  phase,
  onActivate,
  onArrive,
  onReturn,
  reducedMotion,
  skipBoot,
  onInspectBooks,
  onInspectNote,
  onInspectNotepad,
  onInspectDegree
}: CRTStageProps) => {
  // The r3f clock starts with the canvas, so the boot animation is already
  // aligned to when the scene appears. Offsetting it backwards starts the
  // screen past the POST, on the desktop.
  const bootStart = skipBoot ? -(BOOT_DURATION + 0.6) : 0;

  // Adjusted at runtime by PerformanceMonitor; starts conservative so weaker
  // devices (including phones, where we still show the full scene) never open
  // at a resolution they cannot sustain.
  const [dpr, setDpr] = useState(1.25);

  return (
    <Canvas
      shadows
      dpr={dpr}
      camera={{ position: IDLE_CAMERA, fov: CAMERA_FOV, near: 0.05, far: 100 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#0b0b11']} />
      <fog attach="fog" args={['#0b0b11', 4, 12]} />

      <PerformanceMonitor
        onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))}
        onDecline={() => setDpr(1)}
      />

      {/* Dim room: the screen itself does most of the lighting. */}
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[3, 5, 4]}
        intensity={0.8}
        color="#ffe9c8"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4, 2, -3]} intensity={0.25} color="#8fb4ff" />

      <Suspense fallback={null}>
        <Computer
          bootStart={bootStart}
          onActivate={onActivate}
          interactive={phase === 'idle'}
        />

        {/* The desk it all stands on, and the working clutter around it. */}
        <Desk
          interactive={phase === 'idle'}
          onInspectBooks={phase === 'idle' ? onInspectBooks : undefined}
          onInspectNotepad={phase === 'idle' ? onInspectNotepad : undefined}
        />
        <Office
          onInspectNote={phase === 'idle' ? onInspectNote : undefined}
          onInspectDegree={phase === 'idle' ? onInspectDegree : undefined}
        />

        {/* Tightened onto the desk since the clutter arrived: the props are a
            tenth the size of the machine and were landing on two or three
            pixels of shadow map each. */}
        <ContactShadows
          position={[0, 0.001, 0]}
          opacity={0.55}
          scale={4.2}
          blur={2.4}
          far={2}
          resolution={1024}
        />
      </Suspense>

      <CameraRig
        phase={phase}
        onArrive={onArrive}
        onReturn={onReturn}
        reducedMotion={reducedMotion}
      />

      {/* Scene-level grade only. The scanlines and tube vignette live in the
          screen texture, so they stay on the glass instead of the room. */}
      <EffectComposer>
        <Bloom
          intensity={0.55}
          luminanceThreshold={0.32}
          luminanceSmoothing={0.32}
          mipmapBlur
        />
        <Noise opacity={0.03} blendFunction={BlendFunction.OVERLAY} />
        <Vignette offset={0.28} darkness={0.62} />
      </EffectComposer>
    </Canvas>
  );
};

export default CRTStage;

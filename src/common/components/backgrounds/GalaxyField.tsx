import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface GalaxyFieldProps {
  /** Accent colour the whole galaxy is tinted from, as `#rrggbb`. */
  color: string;
  /** Stars in the spiral disc. Reduced on small screens by the caller. */
  count?: number;
  /** Faint stars scattered in a shell well behind the disc. */
  haloCount?: number;
  /** Additive blending reads as light on a dark page; the light theme needs
   *  normal blending instead, or every star washes out to white. */
  additive?: boolean;
  /** Overall presence. This is a page backdrop, so it stays well under 1. */
  opacity?: number;
  /** Whether the disc rotates. */
  animate?: boolean;
}

const DISC_RADIUS = 9;
const ARMS = 3;
/** Total twist an arm accumulates from core to rim, in radians. Much more than
 *  half a turn and the arms overlap into an undifferentiated smear. */
const ARM_TWIST = 3.4;
/** How far stars scatter off the arm centreline, widening toward the rim. */
const ARM_SCATTER = 0.62;
/** Fixed tilt of the disc, so it is seen at an angle rather than edge- or face-on. */
const DISC_TILT = -0.5;
/** Share of disc stars promoted to the larger, brighter foreground layer. */
const BRIGHT_SHARE = 0.06;

/** Rough gaussian in [-1, 1] — three uniforms averaged, which is plenty here. */
const gaussian = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

interface Palette {
  core: THREE.Color;
  mid: THREE.Color;
  rim: THREE.Color;
}

/**
 * Three stops sampled across the disc radius. On a dark page the core burns
 * toward white and the rim fades out; on a light page that inverts — the core
 * deepens and the rim washes toward the paper — so the galaxy stays visible
 * either way from the single accent token.
 */
const buildPalette = (color: string, additive: boolean): Palette => {
  const accent = new THREE.Color(color);
  return additive
    ? {
        core: accent.clone().lerp(new THREE.Color("#ffffff"), 0.5),
        mid: accent.clone(),
        rim: accent.clone().multiplyScalar(0.55),
      }
    : {
        core: accent.clone().lerp(new THREE.Color("#000000"), 0.3),
        mid: accent.clone(),
        rim: accent.clone().lerp(new THREE.Color("#ffffff"), 0.45),
      };
};

interface StarBuffers {
  positions: Float32Array;
  colors: Float32Array;
}

const emptyBuffers = (count: number): StarBuffers => ({
  positions: new Float32Array(count * 3),
  colors: new Float32Array(count * 3),
});

/**
 * Logarithmic spiral arms in the XZ plane, with a thicker bulge at the core.
 * Split across two buffers: most stars are the fine dust of the disc, a small
 * share become the larger foreground stars. Point size is a per-material
 * uniform, so size variation has to come from separate layers.
 */
const buildDisc = (
  count: number,
  palette: Palette
): { dust: StarBuffers; bright: StarBuffers } => {
  const brightCount = Math.round(count * BRIGHT_SHARE);
  const dust = emptyBuffers(count - brightCount);
  const bright = emptyBuffers(brightCount);
  const scratch = new THREE.Color();

  let dustAt = 0;
  let brightAt = 0;

  for (let i = 0; i < count; i++) {
    // Mild inward bias. Anything above ~1 piles enough stars into the bulge
    // that additive blending clips to flat white over the page content.
    const t = Math.pow(Math.random(), 0.85);
    const radius = t * DISC_RADIUS;

    const arm = (i % ARMS) * ((Math.PI * 2) / ARMS);
    const scatter = gaussian() * ARM_SCATTER * (0.35 + t * 1.2);
    const angle = arm + t * ARM_TWIST + scatter;

    // Disc thins out toward the rim.
    const thickness = 0.9 * Math.exp(-t * 3.2) + 0.05;

    if (t < 0.35) {
      scratch.copy(palette.core).lerp(palette.mid, t / 0.35);
    } else {
      scratch.copy(palette.mid).lerp(palette.rim, (t - 0.35) / 0.65);
    }

    const target = brightAt < brightCount && i % 17 === 0 ? bright : dust;
    const at = target === bright ? brightAt++ : dustAt++;

    target.positions[at * 3] = Math.cos(angle) * radius;
    target.positions[at * 3 + 1] = gaussian() * thickness;
    target.positions[at * 3 + 2] = Math.sin(angle) * radius;
    target.colors[at * 3] = scratch.r;
    target.colors[at * 3 + 1] = scratch.g;
    target.colors[at * 3 + 2] = scratch.b;
  }

  return { dust, bright };
};

/** A sparse shell of faint stars far behind the disc, purely for depth. */
const buildHalo = (count: number, palette: Palette): StarBuffers => {
  const buffers = emptyBuffers(count);
  const scratch = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = 18 + Math.random() * 18;

    buffers.positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    buffers.positions[i * 3 + 1] = Math.cos(phi) * radius * 0.55;
    buffers.positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;

    scratch.copy(palette.rim).lerp(palette.mid, Math.random() * 0.6);
    buffers.colors[i * 3] = scratch.r;
    buffers.colors[i * 3 + 1] = scratch.g;
    buffers.colors[i * 3 + 2] = scratch.b;
  }

  return buffers;
};

/**
 * A white radial-gradient sprite. Used as the point map so every star is a soft
 * glow instead of a hard square, and as the core bloom.
 */
const useGlowTexture = (stops: [number, number][]) => {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [offset, alpha] of stops) {
        gradient.addColorStop(offset, `rgba(255,255,255,${alpha})`);
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
    // Stops are literals from the call sites and never change at runtime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
};

interface StarLayerProps extends StarBuffers {
  /** Point size in world units; `sizeAttenuation` scales it with distance. */
  size: number;
  opacity: number;
  additive: boolean;
  map: THREE.Texture;
}

/** One draw call of soft, vertex-coloured points. */
const StarLayer = ({
  positions,
  colors,
  size,
  opacity,
  additive,
  map,
}: StarLayerProps) => {
  const count = positions.length / 3;
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          count={count}
          array={colors}
          itemSize={3}
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        map={map}
        size={size}
        sizeAttenuation
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </points>
  );
};

/**
 * A spiral galaxy rendered as soft points: a tilted three-armed disc with a
 * bright bulge, a faint halo behind it, and a slow rotation. Colour comes
 * entirely from the live `--th-accent` token, so it follows the theme.
 */
const GalaxyField = ({
  color,
  count = 12000,
  haloCount = 1800,
  additive = true,
  opacity = 0.25,
  animate = true,
}: GalaxyFieldProps) => {
  const tiltRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const { viewport, invalidate } = useThree();

  const starTexture = useGlowTexture([
    [0, 1],
    [0.35, 0.55],
    [1, 0],
  ]);
  const bloomTexture = useGlowTexture([
    [0, 0.7],
    [0.2, 0.22],
    [0.5, 0.05],
    [1, 0],
  ]);

  const palette = useMemo(() => buildPalette(color, additive), [color, additive]);
  const { dust, bright } = useMemo(() => buildDisc(count, palette), [count, palette]);
  const halo = useMemo(() => buildHalo(haloCount, palette), [haloCount, palette]);

  // With `frameloop="demand"` (reduced motion) nothing schedules a paint once
  // the geometry swaps, so ask for one explicitly.
  useEffect(() => {
    invalidate();
  }, [invalidate, dust, halo]);

  useFrame((state, delta) => {
    if (!animate) return;

    if (spinRef.current) spinRef.current.rotation.y += delta * 0.035;

    // Ease toward the pointer for a parallax tilt, matching the feel of the
    // rest of the site's pointer-reactive pieces.
    pointer.current.x += (state.pointer.x - pointer.current.x) * 0.03;
    pointer.current.y += (state.pointer.y - pointer.current.y) * 0.03;
    if (tiltRef.current) {
      tiltRef.current.rotation.x = DISC_TILT - pointer.current.y * 0.12;
      tiltRef.current.rotation.z = pointer.current.x * 0.06;
    }
  });

  // Wide enough to anchor the page, without the arms running clean off it.
  const scale = Math.min(1.35, Math.max(0.9, viewport.width / 30));

  return (
    <group ref={tiltRef} rotation={[DISC_TILT, 0, 0]} scale={scale}>
      <group ref={spinRef}>
        <StarLayer
          {...dust}
          size={0.26}
          opacity={opacity}
          additive={additive}
          map={starTexture}
        />
        <StarLayer
          {...bright}
          size={0.6}
          opacity={opacity * 0.7}
          additive={additive}
          map={starTexture}
        />
        <sprite scale={[9, 9, 1]}>
          <spriteMaterial
            map={bloomTexture}
            color={palette.core.getStyle()}
            transparent
            opacity={opacity * (additive ? 0.22 : 0.14)}
            depthWrite={false}
            blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
          />
        </sprite>
      </group>
      <StarLayer
        {...halo}
        size={0.3}
        opacity={opacity * 0.6}
        additive={additive}
        map={starTexture}
      />
    </group>
  );
};

export default GalaxyField;

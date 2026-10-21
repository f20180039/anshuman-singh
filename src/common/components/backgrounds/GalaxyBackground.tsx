import { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useThemeStore } from "../../store/theme-store";
import GalaxyField from "./GalaxyField";
import { luminance, readThemeHex, readThemeRgb } from "./theme-colors";

const ACCENT_FALLBACK: [number, number, number] = [103, 232, 249];
const BG_FALLBACK: [number, number, number] = [3, 7, 18];

interface GalaxyBackgroundProps {
  /** False under `prefers-reduced-motion`: the galaxy renders, but frozen. */
  animate?: boolean;
}

/**
 * Full-bleed three.js galaxy background. Lazy-loaded and mounted after first
 * paint (see BackgroundManager) so three.js never blocks initial render.
 * Re-reads the theme tokens whenever the theme changes.
 */
const GalaxyBackground = ({ animate = true }: GalaxyBackgroundProps) => {
  const theme = useThemeStore((s) => s.theme);
  const [tokens, setTokens] = useState(() => ({
    accent: readThemeHex("--th-accent", ACCENT_FALLBACK),
    bgLuminance: luminance(readThemeRgb("--th-bg", BG_FALLBACK)),
  }));

  useEffect(() => {
    // The theme swap writes the CSS vars on the next frame; read them just after.
    const id = requestAnimationFrame(() =>
      setTokens({
        accent: readThemeHex("--th-accent", ACCENT_FALLBACK),
        bgLuminance: luminance(readThemeRgb("--th-bg", BG_FALLBACK)),
      })
    );
    return () => cancelAnimationFrame(id);
  }, [theme]);

  // Additive blending is what makes stars glow, but it only works over a dark
  // page — on the light theme it would add white onto white.
  const additive = tokens.bgLuminance < 0.5;

  // A phone gets roughly half the stars; the field still reads as a galaxy and
  // the fill cost drops with it.
  const counts = useMemo(() => {
    const narrow = typeof window !== "undefined" && window.innerWidth < 640;
    return narrow
      ? { count: 5500, haloCount: 900 }
      : { count: 12000, haloCount: 1800 };
  }, []);


  return (
    <Canvas
      className="ans-h-full ans-w-full"
      camera={{ position: [0, 0, 30], fov: 55 }}
      gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}
      dpr={[1, 1.5]}
      frameloop={animate ? "always" : "demand"}
    >
      <GalaxyField
        color={tokens.accent}
        additive={additive}
        opacity={additive ? 0.25 : 0.34}
        animate={animate}
        {...counts}
      />
    </Canvas>
  );
};

export default GalaxyBackground;

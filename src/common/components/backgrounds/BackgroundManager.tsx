import { memo, ReactNode, Suspense, lazy, useEffect, useState } from "react";
import GradientOverlay from "./GradientOverlay";
import DecorativeElements from "./DecorativeElements";
import EnergyRibbons from "./EnergyRibbons";

// three.js galaxy lives in its own lazy chunk — only fetched when a page
// actually mounts an animated background, and only after first paint.
const GalaxyBackground = lazy(() => import("./GalaxyBackground"));

interface BackgroundManagerProps {
  children: ReactNode;
  showGradient?: boolean;
  showDecorative?: boolean;
  /** Render the animated three.js galaxy behind the page. */
  showGalaxy?: boolean;
  gradientIntensity?: "low" | "medium" | "high";
}

/** True unless the user asked for reduced motion. */
const useAllowMotion = (): boolean => {
  const [allow, setAllow] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAllow(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return allow;
};

/**
 * Defers a truthy value until the browser is idle after first paint, with a
 * hard timeout fallback so a busy main thread can't starve the mount.
 */
const useDeferredMount = (enabled: boolean, maxDelay = 1200): boolean => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const w = window as typeof window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setReady(true), { timeout: maxDelay });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setReady(true), 200);
    return () => window.clearTimeout(id);
  }, [enabled, maxDelay]);
  return ready;
};

/**
 * Manages background effects for pages
 * Coordinates the gradient wash, the energy ribbons, decorative elements, and
 * the three.js galaxy.
 *
 * Reduced motion still gets the galaxy — just a still frame of it. Dropping it
 * entirely would leave those visitors with a bare gradient.
 */
const BackgroundManager = memo(({
  children,
  showGradient = true,
  showDecorative = true,
  showGalaxy = true,
  gradientIntensity = "low",
}: BackgroundManagerProps) => {
  const allowMotion = useAllowMotion();
  const mountGalaxy = useDeferredMount(showGalaxy);

  return (
    <div className="ans-relative ans-isolate ans-min-h-full ans-w-full ans-overflow-hidden">
      <div className="ans-absolute ans-inset-0 ans-z-0 ans-pointer-events-none">
        {showGradient && <GradientOverlay intensity={gradientIntensity} />}
        {showDecorative && <EnergyRibbons animate={allowMotion} />}
        {showGalaxy && mountGalaxy && (
          // Fixed, not absolute: this container spans the whole scrollable page,
          // so an absolutely positioned galaxy would centre itself at the middle
          // of the document — usually below the fold. Pinned to the viewport it
          // reads as a window onto space instead.
          <div className="ans-fixed ans-inset-0">
            <Suspense fallback={null}>
              <GalaxyBackground animate={allowMotion} />
            </Suspense>
          </div>
        )}
        {showDecorative && <DecorativeElements />}
      </div>
      <div className="ans-relative ans-z-10">{children}</div>
    </div>
  );
});

BackgroundManager.displayName = "BackgroundManager";

export default BackgroundManager;

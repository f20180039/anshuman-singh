import { motion } from "framer-motion";
import { memo } from "react";

interface EnergyRibbonsProps {
  animate?: boolean;
}

/**
 * Two large, heavily blurred conic sweeps that wash colour into the corners.
 * They used to live inside GridPattern; they are not grid, so they outlived it.
 * Rendered behind the galaxy so its stars stay crisp on top.
 */
const EnergyRibbons = memo(({ animate = true }: EnergyRibbonsProps) => (
  <div
    className="ans-absolute ans-inset-0 ans-z-0 ans-pointer-events-none ans-overflow-hidden"
    aria-hidden="true"
  >
    <motion.div
      className="energy-ribbon ans-absolute ans-left-[-12%] ans-top-[8%] ans-h-[52rem] ans-w-[52rem]"
      animate={animate ? { rotate: [0, 10, 0], scale: [1, 1.05, 1] } : undefined}
      transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
    />
    <motion.div
      className="energy-ribbon energy-ribbon-secondary ans-absolute ans-bottom-[-20%] ans-right-[-10%] ans-h-[44rem] ans-w-[44rem]"
      animate={animate ? { rotate: [0, -12, 0], scale: [1, 1.08, 1] } : undefined}
      transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
    />
  </div>
));

EnergyRibbons.displayName = "EnergyRibbons";

export default EnergyRibbons;

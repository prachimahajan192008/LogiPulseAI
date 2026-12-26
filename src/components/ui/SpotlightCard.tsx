import { useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { motion } from 'framer-motion';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  dotPattern?: boolean;
  borderBeam?: boolean;
  onClick?: () => void;
  asButton?: boolean;
  delay?: number;
}

/**
 * 21st.dev-inspired Fancy Bento Spotlight Card:
 * Tracks cursor coordinates to render a subtle radial border & surface illumination,
 * paired with a 1px top specular sheen and optional dot-matrix texture.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(32, 217, 232, 0.14)',
  dotPattern = false,
  borderBeam = false,
  onClick,
  asButton = false,
  delay = 0,
}: SpotlightCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const innerContent = (
    <>
      {/* Subtle 21st.dev dot matrix texture */}
      {dotPattern && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40 dot-matrix-bg"
        />
      )}

      {/* Animated rotating border beam strictly for focal cards */}
      {borderBeam && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] border-beam-mask"
        />
      )}

      {/* Top 1px specular glass sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />

      {/* Pointer-tracking radial surface spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 68%)`,
        }}
      />

      {/* Pointer-tracking illuminated border edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: isHovered ? 1 : 0,
          padding: '1px',
          background: `radial-gradient(240px circle at ${coords.x}px ${coords.y}px, rgba(57, 139, 255, 0.55), rgba(32, 217, 232, 0.25) 40%, transparent 70%)`,
          WebkitMask:
            'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />

      <div className="relative z-10 h-full">{children}</div>
    </>
  );

  const sharedClasses = `group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1422]/85 backdrop-blur-md shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset,0_16px_38px_-20px_rgba(0,0,0,0.75)] transition-colors duration-200 hover:border-white/[0.15] ${className}`;

  if (asButton || onClick) {
    return (
      <motion.div
        ref={containerRef}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ y: -2 }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="h-full"
      >
        <button
          type="button"
          onClick={onClick}
          className={`${sharedClasses} block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398BFF]`}
        >
          {innerContent}
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={sharedClasses}
    >
      {innerContent}
    </motion.div>
  );
}

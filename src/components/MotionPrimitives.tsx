import React, { useEffect, useRef } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { ThemeId } from '../types';

export const THEME_OPTIONS: {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'amber-noir',
    name: 'Noir Gold',
    subtitle: 'Тёплый обсидиан и янтарь',
    swatches: ['#090807', '#F59E0B', '#EA580C'],
  },
  {
    id: 'editorial-paper',
    name: 'Editorial Paper',
    subtitle: 'Светлая бумага и изумруд',
    swatches: ['#F5F1E8', '#0F766E', '#D94626'],
  },
  {
    id: 'matcha-night',
    name: 'Matcha Moss',
    subtitle: 'Ночной лес и лайм',
    swatches: ['#060E0A', '#A3E635', '#10B981'],
  },
  {
    id: 'crimson-carbon',
    name: 'Crimson Carbon',
    subtitle: 'Карбон и неоновый алый',
    swatches: ['#0A0809', '#FF3B5C', '#FB923C'],
  },
];

export const EASE_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const AmbientBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none">
      {/* Subtle architectural dot matrix */}
      <div className="absolute inset-0 dot-matrix-bg opacity-80" />

      {/* Drifting ambient light orbs */}
      <div
        className="absolute -top-[18%] -left-[10%] w-[52vw] max-w-[680px] aspect-square rounded-full blur-[120px] animate-float-slow transition-colors duration-700"
        style={{ background: 'var(--orb-1)' }}
      />
      <div
        className="absolute top-[12%] -right-[12%] w-[44vw] max-w-[560px] aspect-square rounded-full blur-[130px] animate-float-slower transition-colors duration-700"
        style={{ background: 'var(--orb-2)' }}
      />
      <div
        className="absolute -bottom-[22%] left-[28%] w-[46vw] max-w-[600px] aspect-square rounded-full blur-[135px] animate-float-slow transition-colors duration-700"
        style={{ background: 'var(--orb-3)', animationDelay: '-4s' }}
      />

      {/* Soft top vignette */}
      <div
        className="absolute inset-x-0 top-0 h-44"
        style={{
          background:
            'linear-gradient(180deg, var(--bg-base) 0%, transparent 100%)',
          opacity: 0.45,
        }}
      />
    </div>
  );
};

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverLift?: boolean;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  onClick,
  hoverLift = true,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onClick={onClick}
      whileHover={hoverLift ? { y: -5, transition: { type: 'spring', stiffness: 360, damping: 24 } } : undefined}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      className={`spotlight-card surface-card surface-card-hover ${className}`}
    >
      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </motion.div>
  );
};

export const PageTransition: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
    transition={{ duration: 0.34, ease: EASE_EXPO }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerContainer: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className = '', delay = 0 }) => (
  <motion.div
    initial="hidden"
    animate="visible"
    variants={{
      hidden: {},
      visible: {
        transition: {
          delayChildren: delay,
          staggerChildren: 0.055,
        },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 18, scale: 0.97 },
      visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.42, ease: EASE_EXPO },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const AnimatedCounter: React.FC<{ value: number; className?: string }> = ({
  value,
  className = '',
}) => {
  const spring = useSpring(value, { stiffness: 120, damping: 20, mass: 0.7 });
  const display = useTransform(spring, (current) => Math.round(current));

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  return <motion.span className={className}>{display}</motion.span>;
};

export const AnimatedProgressBar: React.FC<{
  percent: number;
  className?: string;
  barClassName?: string;
}> = ({ percent, className = 'h-2', barClassName = '' }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={`w-full rounded-full overflow-hidden relative ${className}`}
      style={{ background: 'var(--bg-chip)' }}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ type: 'spring', stiffness: 160, damping: 24 }}
        className={`h-full rounded-full relative overflow-hidden ${
          barClassName || 'accent-gradient-bg'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
      </motion.div>
    </div>
  );
};

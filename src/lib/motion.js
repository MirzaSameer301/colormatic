import { useEffect, useState } from 'react';

export const SMOOTH_EASE = [0.22, 1, 0.36, 1];

export const spring = {
  type: 'spring',
  stiffness: 320,
  damping: 24,
  mass: 0.7,
};

export const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: SMOOTH_EASE },
  },
};

export const stagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.04 },
  },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.35, ease: SMOOTH_EASE },
  },
};

export const drawPath = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1,
    opacity: 1,
    transition: { duration: 0.8, ease: SMOOTH_EASE },
  },
};

export const floatSlow = {
  animate: {
    y: [0, -5, 0],
    rotate: [0, 1.2, 0],
  },
  transition: {
    duration: 10,
    repeat: Infinity,
    repeatType: 'mirror',
    ease: 'easeInOut',
  },
};

export const inkReveal = {
  hidden: { clipPath: 'circle(0% at 50% 50%)', opacity: 0.7 },
  visible: {
    clipPath: 'circle(75% at 50% 50%)',
    opacity: 1,
    transition: { duration: 0.75, ease: SMOOTH_EASE },
  },
};

export function useMotionPreference() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(media.matches);
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  return { prefersReducedMotion };
}

"use client";

import { motion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";

interface SpeedGaugeProps {
  value: number;
  max?: number;
  label: string;
  unit?: string;
  active?: boolean;
}

const SIZE = 280;
const STROKE = 16;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC_FRACTION = 0.75;
const ARC_LENGTH = CIRCUMFERENCE * ARC_FRACTION;
const ROTATION = 135;

export default function SpeedGauge({
  value,
  max = 500,
  label,
  unit = "Mbps",
  active = false,
}: SpeedGaugeProps) {
  const spring = useSpring(0, { stiffness: 60, damping: 18, mass: 0.6 });

  useEffect(() => {
    spring.set(Math.min(value, max));
  }, [value, max, spring]);

  const dashOffset = useTransform(
    spring,
    (v) => ARC_LENGTH - (v / max) * ARC_LENGTH
  );

  const displayValue = useTransform(spring, (v) => v.toFixed(v < 10 ? 2 : 1));

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="50%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#f472b6" />
          </linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g transform={`rotate(${ROTATION} ${SIZE / 2} ${SIZE / 2})`}>
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={STROKE}
            strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
            strokeLinecap="round"
          />
          <motion.circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth={STROKE}
            strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            filter="url(#glow)"
          />
        </g>
      </svg>

      <div className="absolute flex flex-col items-center">
        <motion.span
          className="text-6xl font-bold tabular-nums tracking-tight text-white"
          animate={active ? { scale: [1, 1.03, 1] } : {}}
          transition={{ repeat: active ? Infinity : 0, duration: 1.2 }}
        >
          <motion.span>{displayValue}</motion.span>
        </motion.span>
        <span className="mt-1 text-sm font-medium uppercase tracking-widest text-white/50">
          {unit}
        </span>
        <span className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300/80">
          {label}
        </span>
      </div>
    </div>
  );
}

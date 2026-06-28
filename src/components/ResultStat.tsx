"use client";

import { motion } from "framer-motion";

interface ResultStatProps {
  label: string;
  value: string;
  unit: string;
  icon: React.ReactNode;
  delay?: number;
}

export default function ResultStat({ label, value, unit, icon, delay = 0 }: ResultStatProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: "easeOut" }}
      className="flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-white/5 px-6 py-4 backdrop-blur-xl"
    >
      <div className="text-cyan-300/80">{icon}</div>
      <span className="text-2xl font-bold tabular-nums text-white">{value}</span>
      <span className="text-[11px] uppercase tracking-widest text-white/40">
        {label} <span className="text-white/30">({unit})</span>
      </span>
    </motion.div>
  );
}

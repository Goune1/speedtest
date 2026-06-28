"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AnimatedBackground from "@/components/AnimatedBackground";
import SpeedGauge from "@/components/SpeedGauge";
import ResultStat from "@/components/ResultStat";
import { runSpeedTest, type Phase } from "@/lib/speedtest";

const PHASE_LABEL: Record<Phase, string> = {
  idle: "Prêt",
  ping: "Mesure de la latence…",
  download: "Test de débit descendant…",
  upload: "Test de débit montant…",
  done: "Terminé",
};

export default function Home() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [running, setRunning] = useState(false);
  const [liveSpeed, setLiveSpeed] = useState(0);
  const [progress, setProgress] = useState(0);
  const [ping, setPing] = useState(0);
  const [jitter, setJitter] = useState(0);
  const [download, setDownload] = useState(0);
  const [upload, setUpload] = useState(0);
  const smoothed = useRef(0);

  const start = useCallback(async () => {
    setRunning(true);
    setPhase("ping");
    setLiveSpeed(0);
    setProgress(0);
    setPing(0);
    setJitter(0);
    setDownload(0);
    setUpload(0);
    smoothed.current = 0;

    const result = await runSpeedTest({
      onPhase: setPhase,
      onPing: (p, j) => {
        setPing(p);
        setJitter(j);
      },
      onDownloadSample: (sample, prog) => {
        smoothed.current = smoothed.current * 0.65 + sample.mbps * 0.35;
        setLiveSpeed(smoothed.current);
        setDownload(smoothed.current);
        setProgress(prog);
      },
      onUploadSample: (sample, prog) => {
        smoothed.current = smoothed.current * 0.6 + sample.mbps * 0.4;
        setLiveSpeed(smoothed.current);
        setUpload(smoothed.current);
        setProgress(prog);
      },
    });

    setPing(result.ping);
    setJitter(result.jitter);
    setDownload(result.download);
    setUpload(result.upload);
    setLiveSpeed(0);
    setRunning(false);
  }, []);

  const gaugeLabel =
    phase === "download" ? "Téléchargement" : phase === "upload" ? "Envoi" : "Vitesse";

  const gaugeValue =
    phase === "download" || phase === "upload" ? liveSpeed : phase === "done" ? download : 0;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-16 text-white">
      <AnimatedBackground />

      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-10 flex flex-col items-center text-center"
      >
        <span className="mb-3 rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-medium uppercase tracking-[0.25em] text-cyan-300/80 backdrop-blur">
          Speedtest
        </span>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Quelle est la{" "}
          <span className="bg-gradient-to-r from-cyan-300 via-indigo-300 to-pink-300 bg-clip-text text-transparent">
            vitesse
          </span>{" "}
          de ta connexion&nbsp;?
        </h1>
        <p className="mt-3 max-w-md text-sm text-white/50">
          Mesure ton ping, ton débit descendant et montant en quelques secondes.
        </p>
      </motion.div>

      <div className="relative flex flex-col items-center">
        <SpeedGauge
          value={gaugeValue}
          max={500}
          label={gaugeLabel}
          active={phase === "download" || phase === "upload"}
        />

        <AnimatePresence mode="wait">
          {!running && phase !== "done" && (
            <motion.button
              key="go"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              onClick={start}
              className="mt-8 rounded-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-pink-400 px-10 py-4 text-lg font-bold text-black shadow-[0_0_40px_rgba(99,102,241,0.45)]"
            >
              GO
            </motion.button>
          )}

          {running && (
            <motion.div
              key="status"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-8 flex flex-col items-center gap-3"
            >
              <span className="text-sm font-medium text-white/60">{PHASE_LABEL[phase]}</span>
              <div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full bg-gradient-to-r from-cyan-400 to-pink-400"
                  animate={{ width: `${Math.round(progress * 100)}%` }}
                  transition={{ ease: "easeOut", duration: 0.2 }}
                />
              </div>
            </motion.div>
          )}

          {!running && phase === "done" && (
            <motion.button
              key="retry"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              onClick={start}
              className="mt-8 rounded-full border border-white/20 bg-white/5 px-8 py-3 text-sm font-semibold uppercase tracking-widest text-white backdrop-blur"
            >
              Relancer
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {(phase === "done" || running) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4"
          >
            <ResultStat
              label="Ping"
              value={ping ? ping.toFixed(0) : "—"}
              unit="ms"
              delay={0}
              icon={<PingIcon />}
            />
            <ResultStat
              label="Jitter"
              value={jitter ? jitter.toFixed(1) : "—"}
              unit="ms"
              delay={0.05}
              icon={<JitterIcon />}
            />
            <ResultStat
              label="Download"
              value={download ? download.toFixed(1) : "—"}
              unit="Mbps"
              delay={0.1}
              icon={<DownloadIcon />}
            />
            <ResultStat
              label="Upload"
              value={upload ? upload.toFixed(1) : "—"}
              unit="Mbps"
              delay={0.15}
              icon={<UploadIcon />}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="mt-16 text-xs text-white/30">
        Construit avec Next.js, Tailwind &amp; Framer Motion
      </footer>
    </main>
  );
}

function PingIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M12 2L2 7v10l10 5 10-5V7L12 2z" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="3" fill="currentColor" />
    </svg>
  );
}

function JitterIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path
        d="M3 12h3l2-7 4 14 3-9 2 5h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3v12m0 0l-4-4m4 4l4-4M5 19h14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 21V9m0 0l-4 4m4-4l4 4M5 5h14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export type Phase = "idle" | "ping" | "download" | "upload" | "done";

export interface SpeedSample {
  t: number;
  mbps: number;
}

export interface SpeedTestResult {
  ping: number;
  jitter: number;
  download: number;
  upload: number;
}

export interface SpeedTestCallbacks {
  onPhase?: (phase: Phase) => void;
  onPing?: (ping: number, jitter: number) => void;
  onDownloadSample?: (sample: SpeedSample, progress: number) => void;
  onUploadSample?: (sample: SpeedSample, progress: number) => void;
}

const PING_SAMPLES = 12;
const PING_TIMEOUT_MS = 4000;
const DOWNLOAD_BYTES = 90 * 1024 * 1024;
const DOWNLOAD_DURATION_MS = 9000;
const DOWNLOAD_HARD_TIMEOUT_MS = DOWNLOAD_DURATION_MS + 4000;
const UPLOAD_BYTES = 24 * 1024 * 1024;
const UPLOAD_CHUNK = 1 * 1024 * 1024;
const UPLOAD_CHUNK_TIMEOUT_MS = 6000;

function withTimeout(ms: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

async function measurePing(): Promise<{ ping: number; jitter: number }> {
  const times: number[] = [];
  for (let i = 0; i < PING_SAMPLES; i++) {
    const { signal, clear } = withTimeout(PING_TIMEOUT_MS);
    const start = performance.now();
    try {
      await fetch(`/api/ping?_=${Date.now()}-${i}`, { cache: "no-store", signal });
      times.push(performance.now() - start);
    } catch {
      times.push(PING_TIMEOUT_MS);
    } finally {
      clear();
    }
  }
  const sorted = [...times].sort((a, b) => a - b);
  const ping = sorted[Math.floor(sorted.length / 2)];
  const diffs = times.slice(1).map((t, i) => Math.abs(t - times[i]));
  const jitter = diffs.reduce((a, b) => a + b, 0) / Math.max(diffs.length, 1);
  return { ping, jitter };
}

async function measureDownload(
  onSample?: (sample: SpeedSample, progress: number) => void
): Promise<number> {
  const controller = new AbortController();
  const hardTimer = setTimeout(() => controller.abort(), DOWNLOAD_HARD_TIMEOUT_MS);
  const start = performance.now();
  let lastTime = start;
  let lastBytes = 0;
  let totalBytes = 0;

  try {
    const res = await fetch(`/api/download?bytes=${DOWNLOAD_BYTES}&_=${Date.now()}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    const reader = res.body?.getReader();
    if (!reader) return 0;

    for (;;) {
      const now0 = performance.now();
      if (now0 - start > DOWNLOAD_DURATION_MS) {
        controller.abort();
        break;
      }

      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value?.byteLength ?? 0;
      const now = performance.now();

      if (now - lastTime > 150) {
        const intervalBytes = totalBytes - lastBytes;
        const intervalSec = (now - lastTime) / 1000;
        const instMbps = (intervalBytes * 8) / intervalSec / 1_000_000;
        onSample?.(
          { t: now - start, mbps: instMbps },
          Math.min(totalBytes / DOWNLOAD_BYTES, 1)
        );
        lastTime = now;
        lastBytes = totalBytes;
      }
    }
  } catch {
    // network stalled or aborted: fall through and report what we measured
  } finally {
    clearTimeout(hardTimer);
  }

  const elapsedSec = (performance.now() - start) / 1000;
  return elapsedSec > 0 ? (totalBytes * 8) / elapsedSec / 1_000_000 : 0;
}

async function measureUpload(
  onSample?: (sample: SpeedSample, progress: number) => void
): Promise<number> {
  const payload = new Uint8Array(UPLOAD_CHUNK);
  crypto.getRandomValues(payload);

  const start = performance.now();
  let totalBytes = 0;
  const chunks = Math.ceil(UPLOAD_BYTES / UPLOAD_CHUNK);

  for (let i = 0; i < chunks; i++) {
    const { signal, clear } = withTimeout(UPLOAD_CHUNK_TIMEOUT_MS);
    const chunkStart = performance.now();
    try {
      await fetch("/api/upload", {
        method: "POST",
        body: payload,
        cache: "no-store",
        signal,
      });
    } catch {
      clear();
      break;
    }
    clear();
    const chunkEnd = performance.now();
    totalBytes += payload.byteLength;

    const intervalSec = (chunkEnd - chunkStart) / 1000;
    const instMbps = (payload.byteLength * 8) / intervalSec / 1_000_000;
    onSample?.(
      { t: chunkEnd - start, mbps: instMbps },
      Math.min(totalBytes / UPLOAD_BYTES, 1)
    );

    if (chunkEnd - start > DOWNLOAD_DURATION_MS) break;
  }

  const elapsedSec = (performance.now() - start) / 1000;
  return elapsedSec > 0 ? (totalBytes * 8) / elapsedSec / 1_000_000 : 0;
}

export async function runSpeedTest(
  callbacks: SpeedTestCallbacks = {}
): Promise<SpeedTestResult> {
  callbacks.onPhase?.("ping");
  const { ping, jitter } = await measurePing();
  callbacks.onPing?.(ping, jitter);

  callbacks.onPhase?.("download");
  const download = await measureDownload(callbacks.onDownloadSample);

  callbacks.onPhase?.("upload");
  const upload = await measureUpload(callbacks.onUploadSample);

  callbacks.onPhase?.("done");
  return { ping, jitter, download, upload };
}

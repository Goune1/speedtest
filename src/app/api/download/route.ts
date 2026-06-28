export const runtime = "edge";

const CHUNK_SIZE = 64 * 1024;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedBytes = Number(searchParams.get("bytes")) || 50 * 1024 * 1024;
  const totalBytes = Math.min(Math.max(requestedBytes, CHUNK_SIZE), 200 * 1024 * 1024);

  const chunk = new Uint8Array(CHUNK_SIZE);
  crypto.getRandomValues(chunk);

  let sent = 0;
  const stream = new ReadableStream({
    pull(controller) {
      if (sent >= totalBytes) {
        controller.close();
        return;
      }
      const remaining = totalBytes - sent;
      const piece = remaining >= CHUNK_SIZE ? chunk : chunk.slice(0, remaining);
      controller.enqueue(piece);
      sent += piece.byteLength;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(totalBytes),
      "Cache-Control": "no-store, no-transform",
    },
  });
}

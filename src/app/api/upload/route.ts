export const runtime = "edge";

export async function POST(request: Request) {
  const reader = request.body?.getReader();
  let bytes = 0;

  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value?.byteLength ?? 0;
    }
  }

  return Response.json(
    { bytes },
    { headers: { "Cache-Control": "no-store, no-transform" } }
  );
}

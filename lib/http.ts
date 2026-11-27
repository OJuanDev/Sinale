export function sameOrigin(request: Request) {
  return request.headers.get("origin") === new URL(process.env.SINALE_ORIGIN || request.url).origin;
}

export function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export async function readObject(request: Request): Promise<Record<string, unknown>> {
  const reader = request.body?.getReader();
  if (!reader) return {};
  let size = 0;
  let raw = "";
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return {};
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    const parsed: unknown = JSON.parse(raw + decoder.decode());
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

export class RequestBodyTooLarge extends Error {
  constructor(){super('REQUEST_TOO_LARGE');Object.setPrototypeOf(this,new.target.prototype);}
}

/** Bound memory before decoding; Content-Length alone cannot bound streamed requests. */
export async function readRequestBody(request: Request, maximum: number): Promise<string> {
  const declared = request.headers.get('content-length');
  if (declared && /^\d+$/.test(declared) && Number(declared) > maximum) {
    await request.body?.cancel();
    throw new RequestBodyTooLarge();
  }
  const reader = request.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > maximum) {
        await reader.cancel();
        throw new RequestBodyTooLarge();
      }
      chunks.push(part.value);
    }
    return Buffer.concat(chunks, total).toString('utf8');
  } finally { reader.releaseLock(); }
}

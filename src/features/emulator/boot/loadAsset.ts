export type AssetProgressListener = (loaded: number, total: number) => void;

function isNode(): boolean {
  return typeof process !== 'undefined' && Boolean(process.versions?.node);
}

/** Under Node (tests), root-relative asset URLs live in public/. */
export function resolveRuntimeUrl(url: string): string {
  return isNode() && url.startsWith('/') ? `${process.cwd()}/public${url}` : url;
}

async function readStream(response: Response, onProgress: AssetProgressListener): Promise<Uint8Array> {
  const total = Number(response.headers.get('content-length')) || 0;
  if (!response.body) return new Uint8Array(await response.arrayBuffer());

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    onProgress(loaded, Math.max(total, loaded));
  }

  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

/** Loads a whole binary asset, reporting download progress. */
export async function loadAsset(url: string, onProgress: AssetProgressListener = () => {}): Promise<Uint8Array> {
  const target = resolveRuntimeUrl(url);
  if (isNode() && target.startsWith('/')) {
    const { readFile } = await import('node:fs/promises');
    return new Uint8Array(await readFile(target));
  }
  const response = await fetch(target);
  if (!response.ok) throw new Error(`Could not download ${url} (HTTP ${response.status}).`);
  return readStream(response, onProgress);
}

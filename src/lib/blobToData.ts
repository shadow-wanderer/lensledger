/** Reads a Blob as a data: URL so a photo can be stored inside the item itself. */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result ?? ''))
    r.onerror = () => reject(new Error('Could not read the photo.'))
    r.readAsDataURL(blob)
  })
}

/**
 * Downloads one of the bundled catalog photos and returns it as a data: URL.
 * Stored on the item, the photo (and its credit) survive backups, restores and moving devices.
 */
export async function fetchCatalogPhoto(localFile: string): Promise<string> {
  // The app is served from a relative base (./), so a relative path works on any host or sub-folder.
  const res = await fetch(`./gear/${encodeURIComponent(localFile)}`)
  if (!res.ok) throw new Error('Could not load the catalog photo.')
  const blob = await res.blob()
  if (!blob.type.startsWith('image/')) throw new Error('The catalog photo file was not an image.')
  return blobToDataUrl(blob)
}

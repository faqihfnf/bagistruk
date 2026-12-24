/**
 * WhatsApp's in-app browser sometimes blocks the async Clipboard API, so this falls back to
 * the legacy selection copy. Returns false when both fail, so the caller can say so.
 */
export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.warn("Clipboard API ditolak, mencoba cara lama.", error);
    }
  }

  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch (error) {
    console.warn("Salin teks gagal.", error);
    return false;
  } finally {
    area.remove();
  }
}

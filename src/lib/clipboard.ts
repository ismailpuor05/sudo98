/** Clipboard write with a quiet fallback for older or insecure contexts. */
export async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through to execCommand */
  }

  const area = document.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    const exec = (document as unknown as Record<string, unknown>)['execCommand'];
    if (typeof exec === 'function') {
      ok = Boolean(exec.call(document, 'copy'));
    }
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

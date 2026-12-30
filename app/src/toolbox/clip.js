/* Put plain text on the clipboard (the owner pastes it to the assistant). Resolves true if it was copied. Nothing is sent anywhere. */
export async function copyText(text){
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText){ await navigator.clipboard.writeText(text); return true; }
  } catch (e){ /* (fall through to the older way) */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand && document.execCommand('copy'); ta.remove();
    return !!ok;
  } catch (e){ return false; }
}

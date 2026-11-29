// Shared helpers for opening / copying emails. No hardcoded personal addresses.
const MAILTO_SAFE_LIMIT = 1800; // browsers & mail apps cut long mailto: links

export const isValidEmail = (v = '') => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function buildMailto({ to, cc, subject, body }) {
  const params = [];
  if (cc) params.push(`cc=${encodeURIComponent(cc)}`);
  params.push(`subject=${encodeURIComponent(subject || '')}`);
  params.push(`body=${encodeURIComponent(body || '')}`);
  // '@' must stay readable in the address part for some mail apps
  return `mailto:${(to || '').trim()}?${params.join('&')}`;
}

/** Opens the user's default mail app. Long letters are shortened in the link
 *  but ALWAYS copied in full to the clipboard. Returns what happened. */
export async function openMailApp({ to, cc, subject, body }) {
  let url = buildMailto({ to, cc, subject, body });
  let truncated = false;
  let copied = false;
  if (url.length > MAILTO_SAFE_LIMIT) {
    truncated = true;
    copied = await copyText(body);
    const note = '\n\n[Letter shortened by your mail app limit — full text was copied; paste it here.]';
    let short = body;
    while (short.length > 100 && buildMailto({ to, cc, subject, body: short + note }).length > MAILTO_SAFE_LIMIT) {
      short = short.slice(0, Math.floor(short.length * 0.85));
    }
    url = buildMailto({ to, cc, subject, body: short + note });
  }
  window.location.href = url;
  return { truncated, copied };
}

/** Opens Gmail compose in a new tab (supports the full body). */
export function openGmailCompose({ to, cc, subject, body }) {
  const q = [
    'view=cm', 'fs=1',
    `to=${encodeURIComponent(to || '')}`,
    cc ? `cc=${encodeURIComponent(cc)}` : '',
    `su=${encodeURIComponent(subject || '')}`,
    `body=${encodeURIComponent(body || '')}`,
  ].filter(Boolean).join('&');
  window.open(`https://mail.google.com/mail/?${q}`, '_blank', 'noopener');
}

export function downloadEmailAsText({ to, subject, body, filename = 'warranty-email.txt' }) {
  const blob = new Blob([`To: ${to}\nSubject: ${subject}\n\n${body}`], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}

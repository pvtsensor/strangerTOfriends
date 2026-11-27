// Shared in-app task progress & response store (no private device/location tracking).
// Persists locally in localStorage and syncs explicit interaction states to Vite dev storage.

const REPORT_STORAGE_KEY = 'stf_visitor_report';

export function getLocalReport() {
  try {
    const raw = localStorage.getItem(REPORT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function updateReport(patch) {
  const next = {
    ...getLocalReport(),
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  fetch('/__admin/progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
    keepalive: true,
  }).catch(() => {});

  return next;
}

export async function fetchServerReport() {
  try {
    const res = await fetch('/__admin/progress', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && Object.keys(data).length > 0) return data;
    }
  } catch {
    // Fall back to localStorage in static mode
  }
  return getLocalReport();
}

export async function resetAllReports() {
  try {
    localStorage.removeItem(REPORT_STORAGE_KEY);
    localStorage.removeItem('stf_visited_pages');
  } catch {
    // Ignore
  }
  try {
    await fetch('/__admin/progress', { method: 'DELETE' });
  } catch {
    // Ignore in static mode
  }
}

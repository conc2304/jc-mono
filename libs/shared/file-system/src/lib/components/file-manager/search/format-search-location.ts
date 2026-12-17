export function formatSearchLocation(path: string): string {
  if (!path || path === '/') return 'Home';
  const trimmed =
    path.endsWith('/') && path.length > 1 ? path.slice(0, -1) : path;
  const parts = trimmed.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? 'Home';
}

export function folderScopeLabel(path: string): string {
  return `In ${formatSearchLocation(path)}`;
}

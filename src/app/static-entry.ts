// HashRouter remains the only router. Static legal entry documents can also
// arrive without a fragment, then normalize to the same public application.
export function staticEntryTarget(
  pathname: string,
  hash: string,
  base: string,
): string | null {
  if (
    !base.startsWith('/') ||
    !base.endsWith('/') ||
    !pathname.startsWith(base)
  )
    return null;
  const relative = pathname.slice(base.length).replace(/\/$/, '');
  if (!relative || relative === 'index.html') return null;
  const route = relative.replace(
    /^(impressum|datenschutz)\/index\.html$/,
    '$1',
  );
  const fragment = hash.startsWith('#/') ? hash : `#/${route}`;
  return base + fragment;
}

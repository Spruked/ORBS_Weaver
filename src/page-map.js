// Runtime geometry is always a fresh projection; it never rewrites the source map.
let map, site;
export async function loadPageMap() {
  const pageId = document.documentElement.dataset.pageId || 'home';
  const [response, siteResponse] = await Promise.all([fetch(`/src/page-maps/${encodeURIComponent(pageId)}.json`, { cache: 'no-store' }), fetch('/src/site-map.json', { cache: 'no-store' })]);
  if (!response.ok || !siteResponse.ok) throw new Error('Page inventory unavailable');
  [map, site] = await Promise.all([response.json(), siteResponse.json()]);
  if (map.page.id !== pageId || (location.pathname !== map.page.route && !(pageId === 'home' && location.pathname === '/index.html'))) throw new Error('Page identity mismatch');
  return map;
}
export const currentPage = () => map?.page;
export function routeForTarget(id) { return site?.targets[id]?.find(target => target.page_id !== map?.page.id)?.route; }
export function definition(id) { return map?.targets.find(target => target.id === id); }
export function definitions() { return map?.targets || []; }
export function plainRect(rect) {
  return Object.fromEntries(['x', 'y', 'width', 'height', 'top', 'right', 'bottom', 'left'].map(key => [key, Math.round(rect[key] * 100) / 100]));
}
export function inspectTarget(id) {
  const target = definition(id);
  if (!target) return { id, ready: false, reason: 'not_in_inventory' };
  const matches = document.querySelectorAll(target.locator);
  if (matches.length !== 1) return { ...target, ready: false, reason: 'identity_unresolved' };
  const element = matches[0], rect = element.getBoundingClientRect(), style = getComputedStyle(element);
  const rendered = element.isConnected && rect.width > 0 && rect.height > 0 && style.visibility === 'visible' && Number(style.opacity) > 0 && !element.closest('[hidden], [inert]');
  const enabled = !element.matches(':disabled, [aria-disabled="true"]');
  const visible = rendered && rect.top >= 0 && rect.left >= 0 && rect.bottom <= innerHeight && rect.right <= innerWidth;
  const x = Math.max(0, Math.min(innerWidth - 1, rect.left + rect.width / 2));
  const y = Math.max(0, Math.min(innerHeight - 1, rect.top + rect.height / 2));
  const hit = visible ? document.elementFromPoint(x, y) : null;
  const unobstructed = !!hit && (hit === element || element.contains(hit));
  return { ...target, resolved: true, rendered: !!rendered, enabled, visible: !!visible, unobstructed, ready: !!visible && enabled && unobstructed,
    viewport_rect: plainRect(rect), document_rect: { x: Math.round(rect.x + scrollX), y: Math.round(rect.y + scrollY), width: Math.round(rect.width), height: Math.round(rect.height) },
    reason: !rendered ? 'not_rendered' : !enabled ? 'disabled' : !visible ? 'outside_viewport' : !unobstructed ? 'obstructed' : 'live_verified' };
}
export function mapSnapshot() {
  return { version: map?.site_world_version, page: map?.page, viewport: { width: innerWidth, height: innerHeight, scrollY }, targets: definitions().map(target => inspectTarget(target.id)) };
}

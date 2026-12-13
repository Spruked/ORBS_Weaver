import { definition, inspectTarget, plainRect, currentPage, routeForTarget } from './page-map.js';

const root = document.querySelector('#orb-root');
const orb = document.querySelector('#orb-body');
const status = document.querySelector('#guidance-status');
const announcement = document.querySelector('#orb-announcement');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const events = [];
let started = false, dismissed = false, manualReduced = false, blockers = [], dirty = true;
let position = { x: innerWidth * .73, y: innerHeight * .5 }, aim = { ...position }, diameter = 80;
let intent = 'ambient', guideSerial = 0, nextAimAt = 0, lastFrame = 0, lastLayoutAt = 0, lastNudge = 0;
const CLEARANCE = 12;
const readSession = key => { try { return sessionStorage.getItem(key); } catch { return null; } };
const writeSession = (key, value) => { try { sessionStorage.setItem(key, value); } catch { /* Storage can be disabled; in-page state still works. */ } };
const reduced = () => motionPreference.matches || manualReduced;

export function record(event_type, evidence = {}, outcome = 'not_applicable') {
  const event = { event_id: crypto.randomUUID(), event_type, occurred_at: new Date().toISOString(), page_id: currentPage()?.id, route: currentPage()?.route, site_world_version: 'pages-2.0', source: 'orb', privacy_class: 'page_geometry_only', outcome, evidence };
  events.push(event);
  if (events.length > 500) events.shift();
  window.dispatchEvent(new CustomEvent(`orbweaver:${event_type}`, { detail: event }));
  return event;
}
function tell(message, state = 'info') {
  const labels = { recovery: '⚠ Guidance unavailable: ', success: '✓ Destination verified: ', progress: '→ Guiding: ', info: '' };
  status.dataset.state = state;
  status.textContent = `${labels[state] || ''}${message}`;
  announcement.textContent = status.textContent;
}
function refreshBlockers() {
  blockers = [...document.querySelectorAll('h1,h2,h3,p,li,a,button,select,input,textarea,summary,label,[role="dialog"]')]
    .filter(node => !root.contains(node) && !node.closest('[hidden], [aria-hidden="true"]') && !node.classList.contains('sr-only'))
    .map(node => ({ node, rect: node.getBoundingClientRect() }))
    .filter(({ rect }) => rect.width > 0 && rect.height > 0 && rect.bottom > -20 && rect.top < innerHeight + 20);
  dirty = false;
}
function safe(point, size = diameter) {
  const r = size / 2 + CLEARANCE;
  if (point.x - r < 0 || point.y - r < 0 || point.x + r > innerWidth || point.y + r > innerHeight) return false;
  return !blockers.some(({ rect }) => point.x + r > rect.left && point.x - r < rect.right && point.y + r > rect.top && point.y - r < rect.bottom);
}
function preferredPoint() {
  const hero = document.querySelector('[data-orb-zone="hero"]').getBoundingClientRect();
  if (hero.top > 0 && hero.top + hero.height * .65 < innerHeight) return { x: hero.left + hero.width / 2, y: hero.top + hero.height / 2 };
  return { x: innerWidth - (innerWidth > 760 ? 95 : 55), y: innerHeight * .45 };
}
function findPlacement(preferred = preferredPoint(), requested = 120) {
  const candidates = [preferred, position];
  for (const zone of document.querySelectorAll('[data-orb-zone]')) {
    const rect = zone.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) continue;
    for (const fraction of [.25, .5, .75]) candidates.push({ x: rect.left + rect.width * fraction, y: rect.top + rect.height / 2 });
  }
  for (let y = 55; y <= innerHeight - 55; y += 34) {
    for (let x = 55; x <= innerWidth - 55; x += 34) candidates.push({ x, y });
  }
  candidates.sort((a, b) => Math.hypot(a.x - preferred.x, a.y - preferred.y) - Math.hypot(b.x - preferred.x, b.y - preferred.y));
  for (let size = Math.min(200, requested); size >= 80; size -= 10) {
    const point = candidates.find(candidate => safe(candidate, size));
    if (point) return { ...point, size };
  }
  return null;
}
function render() {
  root.style.setProperty('--orb-x', `${position.x}px`);
  root.style.setProperty('--orb-y', `${position.y}px`);
  root.style.setProperty('--orb-size', `${diameter}px`);
}
function reconcile(reason = 'layout') {
  refreshBlockers();
  if (dismissed) { root.hidden = true; return; }
  if (!safe(position)) {
    const placement = findPlacement(preferredPoint(), innerWidth > 760 ? 120 : 100);
    if (!placement) { root.hidden = true; return; }
    position = { x: placement.x, y: placement.y };
    diameter = placement.size;
    aim = { ...position };
    record('collision_yielded', { reason, position, diameter });
  }
  root.hidden = false;
  render();
}
function desiredSize() {
  const hero = document.querySelector('[data-orb-zone="hero"]').getBoundingClientRect();
  const insideHero = position.x > hero.left + 60 && position.x < hero.right - 60 && position.y > hero.top + 60 && position.y < hero.bottom - 60;
  return intent === 'guiding' ? (innerWidth > 760 ? 110 : 80) : insideHero ? (innerWidth > 760 ? 200 : 120) : (innerWidth > 760 ? 100 : 80);
}
function chooseAim(time) {
  const phase = time / 2200;
  const candidates = Array.from({ length: 12 }, (_, index) => {
    const angle = phase + index * Math.PI / 6;
    return { x: position.x + Math.cos(angle) * 46, y: position.y + Math.sin(angle) * 30 };
  });
  aim = candidates.find(point => safe(point)) || { ...position };
  nextAimAt = time + 2400;
}
function frame(time) {
  const dt = Math.min(.04, Math.max(0, (time - lastFrame) / 1000));
  lastFrame = time;
  if (dirty || time - lastLayoutAt > 160) { reconcile(); lastLayoutAt = time; }
  if (!dismissed && !root.hidden && !document.hidden) {
    const nextSize = diameter + Math.sign(desiredSize() - diameter) * Math.min(Math.abs(desiredSize() - diameter), dt * 45);
    if (safe(position, nextSize)) diameter = Math.max(80, Math.min(200, nextSize));
    if (!reduced() && document.activeElement !== orb) {
      if (time >= nextAimAt || Math.hypot(aim.x - position.x, aim.y - position.y) < 3) chooseAim(time);
      const distance = Math.hypot(aim.x - position.x, aim.y - position.y);
      if (distance > 0) {
        const step = Math.min(distance, dt * 14);
        const next = { x: position.x + (aim.x - position.x) / distance * step, y: position.y + (aim.y - position.y) / distance * step };
        if (safe(next)) position = next;
        else nextAimAt = 0;
      }
    }
    render();
  }
  requestAnimationFrame(frame);
}
function updateControls() {
  const visibility = document.querySelector('#orb-visibility');
  visibility.textContent = dismissed ? 'Show Orbot' : 'Hide Orbot';
  visibility.setAttribute('aria-pressed', String(dismissed));
  const motion = document.querySelector('#orb-motion');
  motion.textContent = motionPreference.matches ? 'Device reduced motion' : manualReduced ? 'Allow natural movement' : 'Reduce movement';
  motion.setAttribute('aria-pressed', String(reduced()));
  motion.disabled = motionPreference.matches;
}
export function setDismissed(value) {
  dismissed = !!value;
  writeSession('orbweaver-dismissed', String(dismissed));
  guideSerial += 1;
  updateControls();
  reconcile('visitor_visibility');
  record(dismissed ? 'dismissed' : 'reinvoked', { scope: 'session' });
}
export function setReducedMotion(value) {
  manualReduced = !!value;
  writeSession('orbweaver-reduced', String(manualReduced));
  aim = { ...position };
  updateControls();
  record('motion_preference_changed', { reduced: reduced() });
}
function cancelGuidance() { guideSerial += 1; intent = 'ambient'; }
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
async function waitForScroll(ticket) {
  let previous = scrollY, stable = 0;
  const deadline = performance.now() + 2400;
  while (performance.now() < deadline && ticket === guideSerial) {
    await nextFrame();
    stable = Math.abs(scrollY - previous) < .5 ? stable + 1 : 0;
    previous = scrollY;
    if (stable > 8) return;
  }
}
export async function guideToTarget(id) {
  const target = definition(id);
  if (!target) {
    const route = routeForTarget(id);
    if (route) {
      writeSession('orbweaver-pending-guidance', JSON.stringify({ id, route, expires: Date.now() + 60000 }));
      record('navigation_requested', { id, route, guidance_verified: false });
      location.assign(`${route}#${encodeURIComponent(id)}`);
      return false;
    }
  }
  if (!target) { tell('That destination is not available. You can continue using the page navigation.', 'recovery'); record('guidance_failed', { id, reason: 'not_in_inventory' }, 'failure'); return false; }
  const ticket = ++guideSerial;
  const element = document.querySelector(target.locator);
  if (!element || element.matches(':disabled, [aria-disabled="true"]') || element.closest('[hidden], [inert]')) {
    tell('That destination is unavailable right now. Please use the page navigation.', 'recovery');
    record('guidance_failed', { id, reason: 'unavailable' }, 'failure'); return false;
  }
  for (const parent of target.state_dependencies) document.getElementById(parent).open = true;
  intent = 'guiding';
  tell('Locating the requested page content.', 'progress');
  record('guidance_started', { id });
  const rect = element.getBoundingClientRect();
  // Leave room above a destination for the ORB instead of covering its heading.
  window.scrollTo({ top: Math.max(0, scrollY + rect.top - (innerWidth <= 760 ? 160 : 170)), behavior: reduced() ? 'instant' : 'smooth' });
  await waitForScroll(ticket);
  if (ticket !== guideSerial) { record('guidance_interrupted', { id }, 'interrupted'); return false; }
  refreshBlockers();
  const live = inspectTarget(id);
  if (!live.visible || !live.enabled) { intent = 'ambient'; tell('That destination could not be shown. Guidance has stopped.', 'recovery'); record('guidance_failed', { id, reason: live.reason }, 'failure'); return false; }
  const preferred = { x: live.viewport_rect.right + 90, y: live.viewport_rect.top + 30 };
  const placement = findPlacement(preferred, innerWidth > 760 ? 110 : 80);
  if (placement && !dismissed) {
    position = { x: placement.x, y: placement.y }; diameter = placement.size; aim = { ...position }; root.hidden = false; render();
  }
  const before = inspectTarget(id);
  if (!before.ready) { intent = 'ambient'; tell('That destination is obstructed. Guidance has stopped.', 'recovery'); record('guidance_failed', { id, reason: before.reason }, 'failure'); return false; }
  element.classList.add('target-ping');
  record('ping_emitted', { id, rect: before.viewport_rect }, 'success');
  if (!element.matches('a,button,select,input,summary')) element.setAttribute('tabindex', '-1');
  element.focus({ preventScroll: true });
  await new Promise(resolve => setTimeout(resolve, reduced() ? 50 : 650));
  element.classList.remove('target-ping');
  if (ticket !== guideSerial) { record('guidance_interrupted', { id }, 'interrupted'); return false; }
  const observed = inspectTarget(id);
  intent = 'ambient';
  if (!observed.ready) { tell('The destination changed. Please choose it again when you are ready.', 'recovery'); record('guidance_failed', { id, reason: observed.reason }, 'failure'); return false; }
  const title = element.innerText.replace(/\s+/g, ' ').trim();
  tell(title, 'success');
  record('guidance_verified', { id, rect: observed.viewport_rect, observed: 'destination_visible_and_unobstructed', visitor_outcome: 'not_measured' }, 'success');
  return true;
}
export function diagnostics() {
  refreshBlockers();
  return { viewport: { width: innerWidth, height: innerHeight }, position: { ...position }, diameter, dismissed, reduced_motion: reduced(), visible: !root.hidden,
    overlaps: root.hidden ? [] : blockers.filter(({ rect }) => position.x + diameter / 2 > rect.left && position.x - diameter / 2 < rect.right && position.y + diameter / 2 > rect.top && position.y - diameter / 2 < rect.bottom).map(({ node }) => node.id || node.tagName),
    orb_rect: plainRect(orb.getBoundingClientRect()), intent };
}
export const getEventLog = () => structuredClone(events);
export function startOrbRuntime() {
  if (started) return;
  started = true;
  dismissed = readSession('orbweaver-dismissed') === 'true';
  manualReduced = readSession('orbweaver-reduced') === 'true';
  refreshBlockers();
  const initial = findPlacement(preferredPoint(), innerWidth > 760 ? 200 : 120);
  if (initial) { position = { x: initial.x, y: initial.y }; diameter = initial.size; aim = { ...position }; }
  updateControls(); reconcile('initial'); requestAnimationFrame(frame);
  addEventListener('scroll', () => { dirty = true; reconcile('scroll'); }, { passive: true });
  addEventListener('resize', () => { dirty = true; reconcile('resize'); }, { passive: true });
  addEventListener('focusin', () => { dirty = true; });
  addEventListener('wheel', cancelGuidance, { passive: true });
  addEventListener('touchstart', cancelGuidance, { passive: true });
  addEventListener('keydown', event => { if (['Escape', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Tab'].includes(event.key)) cancelGuidance(); if (event.key === 'Escape') setDismissed(true); });
  addEventListener('pointermove', event => {
    if (reduced() || dismissed || root.hidden || event.pointerType === 'touch' || performance.now() - lastNudge < 1200) return;
    const dx = position.x - event.clientX, dy = position.y - event.clientY, distance = Math.hypot(dx, dy);
    if (distance < diameter / 2 || distance > diameter / 2 + 40 || distance === 0) return;
    const next = { x: position.x + dx / distance * 35, y: position.y + dy / distance * 35 };
    if (safe(next)) { aim = next; nextAimAt = performance.now() + 1600; lastNudge = performance.now(); record('polite_nudge', { position: next }); }
  }, { passive: true });
  new ResizeObserver(() => { dirty = true; }).observe(document.querySelector('main'));
  new MutationObserver(() => { dirty = true; }).observe(document.querySelector('main'), { subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'disabled', 'aria-disabled'] });
  motionPreference.addEventListener('change', () => { updateControls(); dirty = true; });
  document.querySelector('#orb-visibility').addEventListener('click', () => setDismissed(!dismissed));
  document.querySelector('#orb-motion').addEventListener('click', () => setReducedMotion(!manualReduced));
  orb.addEventListener('click', () => { announcement.textContent = 'Approved voice is not connected in this landing-page preview. Use the page navigation or guidance demonstration.'; record('voice_unavailable', { reason: 'later_increment' }); });
  record('presence_started', { diameter, reduced_motion: reduced() });
}

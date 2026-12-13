import { loadPageMap, mapSnapshot, definitions } from './page-map.js';
import { startOrbRuntime, guideToTarget, getEventLog, record, diagnostics, setDismissed, setReducedMotion } from './orb-runtime.js';

const plans = {
  services: { name: 'Services and inquiries', goal: 'Help visitors find the right service and prepare a qualified inquiry.', targets: 'Service descriptions, fit questions, process, proof, and the inquiry path.' },
  products: { name: 'Products and purchasing decisions', goal: 'Help visitors compare products and reach an informed purchasing decision.', targets: 'Product differences, approved prices and policies, relevant additions, and the future checkout path.' },
  knowledge: { name: 'Knowledge and support', goal: 'Help visitors reach a useful answer and understand the next step.', targets: 'Documentation, common questions, supporting sources, recovery steps, and escalation.' },
};
let selectedPlan = null;
document.querySelector('#brief-form')?.addEventListener('submit', event => {
  event.preventDefault();
  selectedPlan = plans[document.querySelector('#site-type').value];
  document.querySelector('#brief-recommendation').textContent = `${selectedPlan.goal} Map ${selectedPlan.targets.charAt(0).toLowerCase() + selectedPlan.targets.slice(1)} Start by listing the visitor's three most important questions.`;
  document.querySelector('#brief-result').hidden = false;
  record('brief_prepared', { category: selectedPlan.name, submission: false }, 'success');
  if (window.orbWeaver?.ready) guideToTarget('brief-result-title');
});
document.querySelector('#brief-download')?.addEventListener('click', () => {
  if (!selectedPlan) return;
  const text = `ORBS WEAVER — WEBSITE ORB STARTING BRIEF\n\nWebsite focus: ${selectedPlan.name}\nVisitor goal: ${selectedPlan.goal}\nMap these destinations: ${selectedPlan.targets}\n\nBefore a build:\n1. List your visitors' three most important questions.\n2. Identify the approved sources for products, prices, and policies.\n3. Identify the desired next action and how it will be verified.\n4. Reserve space for an autonomous 80–200 px ORB on desktop and mobile.\n\nThis is a local planning brief. No inquiry, order, payment, or installation has been submitted.\n`;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = 'orbs-weaver-starting-brief.txt'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  record('brief_download_requested', { category: selectedPlan.name, business_outcome: 'not_measured' });
});

window.orbWeaver = { ready: false, guideToTarget, getEventLog, getMap: mapSnapshot, diagnostics, setDismissed, setReducedMotion };
try {
  await loadPageMap();
  const mismatches = definitions().filter(target => document.querySelectorAll(target.locator).length !== 1 || document.querySelector(target.locator).dataset.orbTarget !== target.id);
  if (mismatches.length) throw new Error('Page inventory does not match markup');
  document.querySelectorAll('[data-guidance]').forEach(button => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await guideToTarget(button.dataset.guidance); }
      catch { const status = document.querySelector('#guidance-status'); status.dataset.state = 'recovery'; status.textContent = '⚠ Guidance unavailable: please use the page navigation.'; }
      finally { button.disabled = false; }
    });
  });
  startOrbRuntime();
  window.orbWeaver.ready = true;
  try {
    const pending = JSON.parse(sessionStorage.getItem('orbweaver-pending-guidance') || 'null');
    sessionStorage.removeItem('orbweaver-pending-guidance');
    if (pending?.route === location.pathname && pending.expires > Date.now() && definitions().some(target => target.id === pending.id)) {
      requestAnimationFrame(() => guideToTarget(pending.id));
    }
  } catch { /* Ordinary links still work when session storage is unavailable. */ }
} catch {
  const status = document.querySelector('#guidance-status');
  status.dataset.state = 'recovery';
  status.textContent = '⚠ Guidance unavailable: all page content and ordinary navigation remain available.';
  document.querySelectorAll('[data-guidance]').forEach(button => {
    button.addEventListener('click', () => document.getElementById(button.dataset.guidance)?.scrollIntoView({ behavior: 'instant', block: 'center' }));
  });
}

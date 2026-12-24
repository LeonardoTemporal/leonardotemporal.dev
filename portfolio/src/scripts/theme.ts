type Theme = "light" | "dark";

const root = document.documentElement;
// The DOM changes inside the transition callback, one frame later: a fast second press needs the intended value.
let current: Theme = root.dataset.theme === "light" ? "light" : "dark";
let sweep: ViewTransition | undefined;

function apply(theme: Theme, button: HTMLButtonElement) {
  root.dataset.theme = theme;
  button.setAttribute("aria-pressed", String(theme === "light"));
}

/** The mask keeps growing after it has covered the screen, and the page stays frozen until it ends: stop there. */
function endWhenCovered(transition: ViewTransition) {
  if (transition !== sweep) return;
  const size = parseFloat(getComputedStyle(root, "::view-transition-new(root)").maskSize);
  const opaque = size * 0.87; // The rest of the mask is its soft edge.
  if (opaque >= innerWidth + innerHeight) transition.skipTransition();
  else requestAnimationFrame(() => endWhenCovered(transition));
}

/** While snapshots cover the page every click lands on the root element, so it is passed on to what lies beneath. */
async function forwardClick(event: MouseEvent) {
  if (!sweep || event.target !== root) return;
  const running = sweep;
  running.skipTransition();
  await running.finished;
  document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("a,button,summary,label")?.click();
}

export function setupTheme(button: HTMLButtonElement) {
  button.setAttribute("aria-pressed", String(current === "light"));
  document.addEventListener("click", forwardClick);
  button.addEventListener("click", () => {
    current = current === "light" ? "dark" : "light";
    const next = current;
    try { localStorage.setItem("lt-theme", next); }
    catch { /* Keep the current tab functional. */ }
    sweep?.skipTransition();
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply(next, button);
      return;
    }
    const started = document.startViewTransition(() => apply(next, button));
    sweep = started;
    started.ready.then(() => endWhenCovered(started),
      () => { /* Skipped by a second press or a hidden tab: the theme is already applied. */ });
    started.finished.then(() => { if (sweep === started) sweep = undefined; });
  });
}

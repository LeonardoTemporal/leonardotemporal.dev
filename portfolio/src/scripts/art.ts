/** Plays each drawing when it comes into view, and again when the visitor returns to it. Without this script, or with less motion, the finished drawing stays. */
export function setupArt(drawings: Iterable<HTMLElement>) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const seen = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      if (intersectionRatio >= .55) target.classList.add("on");
      // Back to the first frame only when nobody is looking.
      else if (!isIntersecting) target.classList.remove("on");
    }
  }, { threshold: [0, .55] });
  for (const drawing of drawings) {
    drawing.classList.add("play");
    seen.observe(drawing);
  }
}

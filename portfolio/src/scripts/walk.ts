/** Shows in the drawing the step that is being read. The page arrives with the last step drawn, which is what remains without this script. */
export function setupWalk(walk: HTMLElement): void {
  const scene = walk.querySelector<HTMLElement>(".scene")!;
  const steps = [...walk.querySelectorAll<HTMLElement>(".step")];
  const parts = [...scene.querySelectorAll<HTMLElement>("[data-on]")].map(part => {
    const [from, to] = part.dataset.on!.split("-").map(Number);
    return { part, from, to };
  });
  const pace = scene.querySelectorAll(".pace i");

  function show(step: number): void {
    scene.dataset.step = String(step);
    for (const { part, from, to } of parts) part.classList.toggle("in", from <= step && step <= to);
    steps.forEach((element, i) => element.classList.toggle("now", i + 1 === step));
    pace.forEach((mark, i) => mark.classList.toggle("past", i < step));
  }

  // The reading line sits beside the drawing on wide screens and under it on a phone.
  const phone = matchMedia("(max-width: 900px)");
  let reading: IntersectionObserver | undefined;
  function watch(): void {
    reading?.disconnect();
    const line = phone.matches ? 74 : 52;
    reading = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) show(steps.indexOf(target as HTMLElement) + 1);
    }, { rootMargin: `-${line}% 0px -${100 - line}%` });
    for (const step of steps) reading.observe(step);
  }
  show(1);
  watch();
  phone.addEventListener("change", watch);
}

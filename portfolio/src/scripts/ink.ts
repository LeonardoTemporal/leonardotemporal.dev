import type { Dot } from "./field";

/** Fills the ink of real page text with exactly `count` evenly spaced dots, in the coordinates of `origin`. `gap` is the distance between them. */
export function dotsInText(words: HTMLElement[], origin: DOMRect, count: number): { dots: Dot[]; gap: number } {
  const width = Math.ceil(origin.width), height = Math.ceil(origin.height);
  const ctx = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true })!;
  for (const word of words) {
    const text = word.firstChild as Text, style = getComputedStyle(word), range = document.createRange();
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText(text.data);
    // Letter by letter where the page put them: canvas spacing and kerning differ between browsers.
    [...text.data].forEach((letter, i) => {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const box = range.getBoundingClientRect();
      ctx.save();
      ctx.translate(box.left - origin.left, box.top - origin.top + (box.height - up - down) / 2 + up);
      // Canvas cannot ask for the expanded width of the font, so each letter is stretched to the room it has on the page.
      ctx.scale(box.width / ctx.measureText(letter).width, 1);
      ctx.fillText(letter, 0, 0);
      ctx.restore();
    });
  }
  const ink = ctx.getImageData(0, 0, width, height).data;
  const sample = (gap: number) => {
    const found: Dot[] = [];
    for (let y = gap / 2, row = 0; y < height; y += gap * .866, row++)
      for (let x = row % 2 ? gap / 2 : 0; x < width; x += gap)
        if (ink[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 120) found.push({ x, y, depth: 1 });
    return found;
  };
  let low = .5, high = 14;
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2;
    if (sample(middle).length >= count) low = middle;
    else high = middle;
  }
  const dots = sample(low), extra = dots.length - count;
  return { dots: dots.filter((_, i) => Math.floor((i + 1) * extra / dots.length) === Math.floor(i * extra / dots.length)), gap: low };
}

/** The same order on every visit. */
export function shuffle<T>(items: T[]): T[] {
  const mixed = [...items];
  let seed = 7;
  for (let i = mixed.length - 1; i > 0; i--) {
    seed = seed * 16807 % 2147483647;
    const j = seed % (i + 1);
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}

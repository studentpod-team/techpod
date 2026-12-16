// Adds `is-visible` to [data-reveal] elements as they enter the viewport.
// Elements marked [data-replay] play again every time they re-enter (and reverse when fully out of view).
const items = document.querySelectorAll<HTMLElement>('[data-reveal]');
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const el = e.target as HTMLElement;
      const replay = el.hasAttribute('data-replay');
      if (e.isIntersecting && e.intersectionRatio >= 0.15) {
        el.classList.add('is-visible');
        if (!replay) io.unobserve(el);
      } else if (replay && e.intersectionRatio === 0) {
        el.classList.remove('is-visible');
      }
    }
  },
  { threshold: [0, 0.15] },
);
items.forEach((el) => io.observe(el));

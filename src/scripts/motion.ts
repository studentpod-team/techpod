// Scroll storytelling for the services section. (Project parallax is pure CSS: see ProjectCard.astro.)

// 1) Services: the item nearest the viewport centre drives the sticky visual, the step counter and the dots.
const story = document.querySelector<HTMLElement>('[data-story]');
if (story) {
  const items = [...story.querySelectorAll<HTMLElement>('[data-story-item]')];
  const visuals = [...story.querySelectorAll<HTMLElement>('[data-story-visual]')];
  const dots = [...story.querySelectorAll<HTMLElement>('[data-story-dot]')];
  const count = story.querySelector<HTMLElement>('[data-story-current]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;

  const setActive = (i: number) => {
    if (i === active && story.hasAttribute('data-ready')) return;
    story.setAttribute('data-ready', '');
    items.forEach((el, n) => el.classList.toggle('is-active', n === i));
    visuals.forEach((el, n) => el.classList.toggle('is-active', n === i));
    dots.forEach((el, n) => {
      el.classList.toggle('is-active', n === i);
      n === i ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current');
    });
    if (count && i !== active) {
      count.textContent = String(i + 1).padStart(2, '0');
      count.classList.remove('tick');
      void count.offsetWidth; // restart the CSS animation
      count.classList.add('tick');
    }
    active = i;
    document.dispatchEvent(new CustomEvent('services:active', { detail: { index: i } })); // the bot reacts to the service in focus
  };
  const goTo = (i: number) => items[i]?.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' });

  // Brief settle delay: a short scroll back and forth over a boundary won't flip the visual (and replay its build-in).
  let settle = 0;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const i = items.indexOf(e.target as HTMLElement);
        clearTimeout(settle);
        settle = window.setTimeout(() => setActive(i), 110);
      }
    },
    { rootMargin: '-45% 0px -45% 0px' },
  );
  // The first visual is server-rendered active (no-JS fallback); hold it back until the stage is on screen so its build-in is actually seen.
  const stage = story.querySelector<HTMLElement>('.story__stage');
  if (stage && visuals[0]) {
    visuals[0].classList.remove('is-active');
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      if (active === 0) visuals[0].classList.add('is-active');
    }, { threshold: 0.6 });
    seen.observe(stage);
  }
  items.forEach((el) => io.observe(el));
  dots.forEach((el, i) => el.addEventListener('click', () => goTo(i)));
}

// 2) Pricing pin + reliable same-page anchor navigation.
//    The pin sticks when its bottom edge reaches the viewport bottom so tall pricing cards scroll through
//    fully before About slides over them. A non-sticky sentinel directly before `.pin` gives the exact
//    static flow position of #pricing (immune to Astro emitting <script> tags between sections).
const pin = document.querySelector<HTMLElement>('[data-pin]');
const pinSentinel = document.querySelector<HTMLElement>('[data-pin-sentinel]');
const pricingTop = () => {
  const navH = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  if (pinSentinel) return Math.max(0, pinSentinel.getBoundingClientRect().top + window.scrollY - navH);
  if (!pin) return 0;
  let prev = pin.previousElementSibling;
  while (prev && (prev.tagName === 'SCRIPT' || prev.tagName === 'STYLE' || prev.tagName === 'TEMPLATE')) {
    prev = prev.previousElementSibling;
  }
  return prev ? Math.max(0, prev.getBoundingClientRect().bottom + window.scrollY - navH) : 0;
};

if (pin) {
  const setTop = () => pin.style.setProperty('--pin-top', `${Math.min(0, window.innerHeight - pin.offsetHeight)}px`);
  new ResizeObserver(setTop).observe(pin);
  window.addEventListener('resize', setTop);
  setTop();

  // Direct loads / history navigation to /#pricing from subpages or back-forward buttons.
  const snapPricing = () => {
    if (location.hash === '#pricing') window.scrollTo({ top: pricingTop(), behavior: 'auto' });
  };
  requestAnimationFrame(snapPricing);
  window.addEventListener('hashchange', snapPricing);
  window.addEventListener('load', snapPricing, { once: true });
}

// Intercept same-page hash links so repeat clicks on the current hash, #top, and sticky #pricing always work.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href*="#"]');
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname) return;
  const hash = url.hash;
  if (!hash || hash === '#main' || hash === '#team') return; // skip link & Team.astro custom formed landing

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth';

  if (hash === '#top') {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior });
    if (location.hash !== hash) history.pushState(null, '', hash);
    return;
  }
  if (hash === '#pricing' && pin) {
    e.preventDefault();
    window.scrollTo({ top: pricingTop(), behavior });
    if (location.hash !== hash) history.pushState(null, '', hash);
    return;
  }
  const target = document.getElementById(hash.slice(1));
  if (target) {
    e.preventDefault();
    const navH = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - navH);
    window.scrollTo({ top, behavior });
    if (location.hash !== hash) history.pushState(null, '', hash);
  }
});

// 5) Hero: the dot grid lights up under the pointer (hover-capable devices, motion allowed). Position is eased; CSS reads --mx/--my.
const hero = document.querySelector<HTMLElement>('[data-hero]');
if (hero && matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const tick = () => {
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    hero.style.setProperty('--mx', `${x}px`);
    hero.style.setProperty('--my', `${y}px`);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
  };
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    tx = e.clientX - r.left; ty = e.clientY - r.top;
    if (!hero.classList.contains('is-pointer')) { x = tx; y = ty; hero.classList.add('is-pointer'); }
    if (!raf) raf = requestAnimationFrame(tick);
  });
  hero.addEventListener('pointerleave', () => hero.classList.remove('is-pointer'));
}

// 6) Nav: transparent and borderless at the very top, solid blur once scrolled.
const nav = document.querySelector<HTMLElement>('.nav');
if (nav) {
  const onScroll = () => nav.toggleAttribute('data-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// 7) Nav: scroll-spy. The last section (in page order) inside the viewport's middle band is "current";
//    above the first section, Home is. A single indicator glides under the current desktop link.
const spyLinks = [...document.querySelectorAll<HTMLAnchorElement>('.nav__desktop a')];
const mobileLinks = [...document.querySelectorAll<HTMLAnchorElement>('.nav__mobile li a')];
const indicator = document.querySelector<HTMLElement>('.nav__indicator');
// Scroll-spy only applies on the home page, where the sections are.
if (spyLinks.length && document.querySelector('[data-hero]')) {
  type SpyTarget = { a?: HTMLAnchorElement; m?: HTMLAnchorElement; el: Element | null };
  const targets: SpyTarget[] = spyLinks.map((a, i) => ({ a, m: mobileLinks[i], el: a.hash && a.hash !== '#top' ? document.querySelector(a.hash) : null }));
  // Contact has no nav link; observing it after #faq overrides the sticky #pricing section underneath.
  const contactEl = document.querySelector('#contact');
  if (contactEl) targets.push({ el: contactEl });
  const live = new Set<Element>();
  let current: HTMLAnchorElement | undefined;

  const place = () => {
    if (!indicator || !current) return;
    indicator.style.setProperty('--x', `${current.offsetLeft}px`);
    indicator.style.setProperty('--w', `${current.offsetWidth}px`);
  };
  const update = () => {
    let cur: SpyTarget | undefined;
    for (const t of targets) if (t.el && live.has(t.el)) cur = t;
    targets.forEach((t) => {
      const on = t === cur;
      if (t.a) { t.a.toggleAttribute('aria-current', on); if (on) t.a.setAttribute('aria-current', 'true'); }
      if (t.m) { t.m.toggleAttribute('aria-current', on); if (on) t.m.setAttribute('aria-current', 'true'); }
    });
    if (!cur?.a) {
      current = undefined;
      indicator?.classList.remove('is-ready');
      return;
    }
    if (cur.a !== current) {
      const first = !current;
      current = cur.a;
      place();
      if (first && indicator) requestAnimationFrame(() => indicator.classList.add('is-ready')); // no glide-in from 0 on first paint
    }
  };

  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.isIntersecting ? live.add(e.target) : live.delete(e.target);
      update();
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  targets.forEach((t) => t.el && spy.observe(t.el));
  update();
  addEventListener('resize', place);
  document.fonts?.ready.then(place);
}

// 8) Nav: mobile menu closes on link tap, Escape or outside tap.
const mobileMenu = document.querySelector<HTMLDetailsElement>('.nav__mobile');
if (mobileMenu) {
  mobileMenu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { mobileMenu.open = false; }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.open) { mobileMenu.open = false; mobileMenu.querySelector('summary')?.focus(); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (mobileMenu.open && !mobileMenu.contains(e.target as Node)) mobileMenu.open = false;
  });
}

// 9) Pricing: spotlight follows the pointer (hover-capable devices, motion allowed).
if (matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  document.querySelectorAll<HTMLElement>('[data-plan-card]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

// 10) Contact: plan preselect, copy email, and a clean mailto / WhatsApp message built from the form.
const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
if (form) {
  const email = form.dataset.email ?? '';
  const wa = form.dataset.whatsapp ?? '';
  const endpoint = form.dataset.endpoint ?? '';
  const chip = form.querySelector<HTMLElement>('[data-plan-chip]');
  const chipName = form.querySelector<HTMLElement>('[data-plan-name]');
  const status = form.querySelector<HTMLElement>('[data-form-status]');
  const submit = form.querySelector<HTMLButtonElement>('.form__submit');
  let plan = '';
  let sending = false;

  const setPlan = (name: string) => {
    plan = name;
    if (chip && chipName) { chipName.textContent = name; chip.hidden = !name; }
  };
  document.querySelectorAll<HTMLAnchorElement>('a[data-plan]').forEach((a) => a.addEventListener('click', () => setPlan(a.dataset.plan ?? '')));
  form.querySelector('[data-plan-clear]')?.addEventListener('click', () => setPlan(''));
  form.addEventListener('input', () => {
    if (submit?.getAttribute('data-state') === 'done') submit.setAttribute('data-state', 'idle');
  });

  const field = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value.trim() ?? '';
  const details = () => {
    const services = [...form.querySelectorAll<HTMLInputElement>('input[name="services"]:checked')].map((i) => i.value);
    return { name: field('name'), from: field('email'), message: field('message'), services, plan };
  };

  // Preferred path: POST to the configured form backend and confirm in-page (no mail client needed).
  const sendToEndpoint = async (d: ReturnType<typeof details>) => {
    sending = true;
    if (submit) { submit.disabled = true; submit.setAttribute('data-state', 'busy'); }
    status?.removeAttribute('data-tone');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name: d.name, email: d.from, message: d.message, _gotcha: field('_gotcha'), services: d.services.join(', '), plan: d.plan, _subject: `Project enquiry from ${d.name}` }),
      });
      if (!res.ok) throw new Error(String(res.status));
      submit?.setAttribute('data-state', 'done');
      if (status) status.textContent = 'Thank you. We have your message and will reply by email soon.';
      form.reset();
      setPlan('');
    } catch {
      submit?.setAttribute('data-state', 'idle');
      if (status) { status.setAttribute('data-tone', 'error'); status.innerHTML = `Sorry, that did not send. Please email us at <a href="mailto:${email}">${email}</a> or use WhatsApp.`; }
    } finally {
      sending = false;
      if (submit) submit.disabled = false;
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (sending || field('_gotcha')) return; // ignore duplicate submits and honeypot bots
    const d = details();
    if (endpoint) { void sendToEndpoint(d); return; }
    // No backend configured: send a tidy, formatted email instead of the raw text/plain form post
    const lines = [
      `Name: ${d.name}`,
      `Email: ${d.from}`,
      d.services.length ? `Needs: ${d.services.join(', ')}` : '',
      d.plan ? `Interested in plan: ${d.plan}` : '',
      '',
      d.message,
    ].filter((l, i) => l !== '' || i > 3);
    sending = true;
    if (submit) { submit.disabled = true; submit.setAttribute('data-state', 'busy'); }
    setTimeout(() => {
      location.href = `mailto:${email}?subject=${encodeURIComponent(`Project enquiry from ${d.name}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
      sending = false;
      if (submit) { submit.disabled = false; submit.setAttribute('data-state', 'done'); }
      if (status) status.innerHTML = `Your email app should have opened with your message ready to send. If not, email us at <a href="mailto:${email}">${email}</a>.`;
    }, 700);
  });

  form.querySelector('[data-wa]')?.addEventListener('click', () => {
    const d = details();
    const text = [
      `Hi, ${d.name ? `I'm ${d.name}. ` : ''}I'd like to talk about a project.`,
      d.services.length ? `Needs: ${d.services.join(', ')}` : '',
      d.plan ? `Plan: ${d.plan}` : '',
      d.message,
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
}

document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const live = document.querySelector<HTMLElement>('[data-copy-status]');
    try { await navigator.clipboard.writeText(btn.dataset.copy ?? ''); } catch { return; }
    btn.classList.add('is-copied');
    if (live) live.textContent = 'Email address copied to clipboard';
    setTimeout(() => { btn.classList.remove('is-copied'); if (live) live.textContent = ''; }, 2000);
  });
});

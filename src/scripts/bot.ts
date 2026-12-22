// The TechPod bot ("Pod"): one fixed mascot that follows the page.
//  - mood (eyes) changes with the section in view     - waves + a little "thought" bubble on each change
//  - glides into the FAQ slot while the FAQ is on screen - eyes follow the pointer, happy ^ ^ eyes on hover
//  - click: talks (typewriter + babble sound), with a contextual call to action
//  - click a lot: giggles -> dizzy -> squeezed eyes -> falls asleep (a click wakes it up)
// Motion is skipped under prefers-reduced-motion (the bot stays in its corner; eyes and text still change).
import { blip, emote, type Emote } from './bot-sound';
import { initAsk } from './bot-ask';

const wrap = document.querySelector<HTMLElement>('[data-bot-wrap]');
const move = document.querySelector<HTMLElement>('[data-bot-move]');
const bot = document.querySelector<HTMLButtonElement>('[data-bot]');
const bubble = document.querySelector<HTMLElement>('[data-bot-bubble]');
const textEl = document.querySelector<HTMLElement>('[data-bot-text]');
const ctaEl = document.querySelector<HTMLAnchorElement>('[data-bot-cta]');
const live = document.querySelector<HTMLElement>('[data-bot-live]');

if (wrap && move && bot && bubble && textEl && ctaEl) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const small = matchMedia('(max-width: 40rem)');
  const root = document.documentElement;

  type Base = 'hello' | 'code' | 'spark' | 'star' | 'dollar' | 'heart' | 'wink' | 'question' | 'cloud';
  type Mood = Base | 'laugh' | 'dizzy' | 'squint' | 'sleep';

  // ---- Face: what the eyes show = click reaction > hover > section mood --------------------------------------
  let base: Base = 'hello';
  let override: Mood | null = null;
  let hover = false;
  let overrideTimer = 0;
  const render = () => {
    // Under the FAQ the big Pod keeps normal, pointer-following eyes (a floating ? sits above its head instead).
    const m: Mood = override ?? (hover ? 'laugh' : base === 'question' && root.hasAttribute('data-bot-docked') ? 'hello' : base);
    bot.dataset.mood = m;
    bot.classList.toggle('is-dizzy', m === 'dizzy');
    bot.classList.toggle('is-squint', m === 'squint');
    bot.classList.toggle('is-sleep', m === 'sleep');
  };
  const setOverride = (m: Mood | null, ms = 0) => {
    clearTimeout(overrideTimer);
    override = m;
    render();
    if (m && ms) overrideTimer = window.setTimeout(() => setOverride(null), ms);
  };

  // ---- Bubble: frosted card; typewriter text (with babble sound when it is a reply to a click) ---------------
  let talkTimer = 0;
  let typeTimer = 0;
  let typeStart = 0;
  const hideSoon = (ms: number) => {
    clearTimeout(talkTimer);
    talkTimer = window.setTimeout(() => bot.classList.remove('is-talking'), ms);
  };
  type Cta = { label: string; href: string } | undefined;
  const talk = (text: string, o: { speech?: boolean; voice?: boolean; cta?: Cta; ms?: number; delay?: number } = {}) => {
    const { speech = false, voice = false, cta, ms = 2800, delay = 0 } = o;
    bubble.classList.toggle('is-speech', speech);
    bubble.classList.toggle('is-thought', !speech);
    bubble.classList.toggle('has-cta', !!cta);
    ctaEl.hidden = !cta;
    if (cta) { ctaEl.textContent = `${cta.label} →`; ctaEl.href = cta.href; }
    if (live) live.textContent = text;
    bot.classList.add('is-talking');
    clearInterval(typeTimer);
    clearTimeout(typeStart);
    if (reduce.matches) {
      textEl.textContent = text;
    } else {
      textEl.textContent = '';
      let i = 0;
      typeStart = window.setTimeout(() => {
        typeTimer = window.setInterval(() => {
          const ch = text[i++];
          textEl.textContent += ch;
          if (voice && ch !== ' ' && i % 2 === 0) blip(ch); // one syllable every other letter
          if (i >= text.length) clearInterval(typeTimer);
        }, 28);
      }, delay);
    }
    hideSoon(ms + delay + (reduce.matches ? 0 : text.length * 28));
  };
  // Hovering the bubble keeps it open (so its link can be reached).
  bubble.addEventListener('pointerenter', () => clearTimeout(talkTimer));
  bubble.addEventListener('pointerleave', () => hideSoon(1500));
  ctaEl.addEventListener('click', () => bot.classList.remove('is-talking'));

  const waveTimerRef = { t: 0 };
  const wave = () => {
    if (reduce.matches) return;
    bot.classList.remove('is-waving');
    void bot.offsetWidth; // restart the CSS animation
    bot.classList.add('is-waving');
    clearTimeout(waveTimerRef.t);
    waveTimerRef.t = window.setTimeout(() => bot.classList.remove('is-waving'), 1900);
  };
  let hopTimer = 0;
  const hop = () => {
    bot.classList.remove('is-hop');
    void bot.offsetWidth;
    bot.classList.add('is-hop');
    clearTimeout(hopTimer);
    hopTimer = window.setTimeout(() => bot.classList.remove('is-hop'), 560);
  };

  // Phones: a tiny buzz on reactions (Android; ignored elsewhere).
  const buzz = (p: number | number[]) => {
    if (reduce.matches || !('vibrate' in navigator)) return;
    try { navigator.vibrate(p); } catch { /* not allowed */ }
  };

  // ---- 1) Section moods: the section in the viewport's middle band decides the eyes ---------------------------
  const sections: { sel: string; mood: Base; say: string }[] = [
    { sel: '[data-hero]', mood: 'hello', say: "Hi! I'm Pod, the TechPod bot." },
    { sel: '#tech', mood: 'code', say: 'Our stack.' },
    { sel: '#services', mood: 'spark', say: 'Software, AI, cloud and security.' },
    { sel: '#projects', mood: 'star', say: "Things we've built." },
    { sel: '#team', mood: 'star', say: 'Growing talent together.' },
    { sel: '#pricing', mood: 'dollar', say: 'Pick how we work together.' },
    { sel: '#about', mood: 'heart', say: 'Nice to meet you.' },
    { sel: '#contact', mood: 'wink', say: "Let's talk." },
    { sel: '#faq', mood: 'question', say: 'Ask away.' },
  ];
  const targets = sections.map((s) => ({ ...s, el: document.querySelector(s.sel) })).filter((s): s is typeof s & { el: Element } => !!s.el);
  const inView = new Set<Element>();
  let settle = 0;
  let svcNow: { mood: Base; say: string } | null = null;

  // Pricing: if someone lingers, offer help once (a conversion nudge, never repeated).
  let pricingTimer = 0;
  let pricingShown = false;
  let lastSay = '';
  const setBase = (next: Base, say: string) => {
    if (next === base && say === lastSay) return; // same mood but a different line (e.g. two "code" services) still speaks
    const moodChanged = next !== base;
    lastSay = say;
    base = next;
    clearTimeout(pricingTimer);
    if (next === 'dollar' && !pricingShown) {
      pricingTimer = window.setTimeout(() => {
        if (base !== 'dollar' || override || sleeping) return;
        pricingShown = true;
        talk('Not sure which fits? Tell us about your project.', { speech: true, cta: { label: 'Talk to us', href: '#contact' }, ms: 7000 });
      }, 8000);
    }
    if (override) return; // busy reacting to clicks: just remember where we are
    if (moodChanged) render();
    if (!reduce.matches) {
      wave();
      if (!small.matches) talk(say); // on phones the bubble only appears when tapped
    }
  };
  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.isIntersecting ? inView.add(e.target) : inView.delete(e.target);
      let cur = targets.find((t) => inView.has(t.el)); // later sections win (pricing stays pinned under About)
      for (const t of targets) if (inView.has(t.el)) cur = t;
      if (!cur) return;
      const c = cur.sel === '#services' && svcNow ? svcNow : cur; // inside Services the eyes follow the service in focus
      clearTimeout(settle);
      settle = window.setTimeout(() => setBase(c.mood, c.say), 110); // ignore fast flicks across a boundary
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  targets.forEach((t) => spy.observe(t.el));

  // Footer / open mobile menu: step aside so we never cover links.
  const footer = document.querySelector('footer');
  let footerNear = false;
  let docked = false;
  const refreshHidden = () => wrap.toggleAttribute('data-hidden', footerNear && !docked); // the Ask stage sits just above the footer
  if (footer) new IntersectionObserver(([e]) => { footerNear = e.isIntersecting; refreshHidden(); }, { rootMargin: '0px 0px -120px 0px' }).observe(footer);
  document.querySelector<HTMLDetailsElement>('.nav__mobile')?.addEventListener('toggle', (e) => wrap.toggleAttribute('data-menu', (e.currentTarget as HTMLDetailsElement).open));

  // Services: the eyes and bubble follow whichever service is in focus (event comes from scripts/motion.ts).
  const servicesEl = document.querySelector('#services');
  const svcMap: [RegExp, Base, string][] = [
    [/\bAI\b/i, 'spark', 'AI agents that do real work.'],
    [/secur/i, 'star', 'Secure by design.'],
    [/cloud/i, 'cloud', 'Cloud that scales quietly.'],
    [/software/i, 'code', 'Software built around you.'],
    [/web/i, 'code', 'Fast, accessible websites.'],
    [/mobile/i, 'wink', 'iOS and Android apps.'],
    [/\bUI\b|design/i, 'heart', 'Design people enjoy using.'],
  ];
  document.addEventListener('services:active', (e) => {
    const index = (e as CustomEvent<{ index: number }>).detail.index;
    const name = document.querySelectorAll('[data-story-item] .svc__name')[index]?.textContent ?? '';
    const hit = svcMap.find(([re]) => re.test(name));
    if (!hit) return;
    svcNow = { mood: hit[1], say: hit[2] };
    if (servicesEl && inView.has(servicesEl)) setBase(hit[1], hit[2]);
  });

  // Projects: hovering a card makes Pod notice it.
  const projects = document.querySelector('[data-projects]');
  let lastProject: Element | null = null;
  projects?.addEventListener('pointerover', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse' || override || sleeping) return;
    const card = (e.target as Element).closest<HTMLElement>('.project');
    if (!card || card === lastProject) return;
    lastProject = card;
    if (card.dataset.title) talk(`Ooh, ${card.dataset.title}!`, { ms: 2200 });
  });
  projects?.addEventListener('pointerleave', () => { lastProject = null; });

  // Scrolling way too fast (desktop only; link jumps don't count) makes Pod dizzy.
  let navJump = 0;
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('a[href*="#"], [data-story-dot], [data-story-item]')) navJump = performance.now() + 2500; });
  let lastY = scrollY;
  let lastT = performance.now();
  let fast = 0;
  let scrollCool = 0;
  addEventListener('scroll', () => {
    const t = performance.now();
    const v = (Math.abs(scrollY - lastY) / Math.max(1, t - lastT)) * 1000; // px per second
    lastY = scrollY; lastT = t;
    fast = v > 5500 ? fast + 1 : Math.max(0, fast - 1);
    if (fast >= 5 && t > scrollCool && t > navJump && !override && !sleeping && !reduce.matches && finePointer.matches) {
      scrollCool = t + 10000;
      fast = 0;
      setOverride('dizzy', 1800);
      talk('Whoa, slow down!', { speech: true, ms: 1600 });
    }
  }, { passive: true });

  // Idle: after a while Pod looks around, then dozes off; any activity wakes it with a wave.
  let lastActive = performance.now();
  let idleStage = 0;
  let idleAsleep = false;
  const lookAt = (x: number, y: number) => { bot.style.setProperty('--ex', `${x}px`); bot.style.setProperty('--ey', `${y}px`); };
  const activity = () => {
    lastActive = performance.now();
    idleStage = 0;
    if (idleAsleep) { idleAsleep = false; setOverride(null); wave(); }
  };
  ['pointermove', 'pointerdown', 'keydown', 'scroll', 'wheel'].forEach((ev) => addEventListener(ev, activity, { passive: true }));
  setInterval(() => {
    if (document.hidden || reduce.matches || sleeping) return;
    const idle = performance.now() - lastActive;
    if (idle > 15000 && idleStage === 0) {
      idleStage = 1; // look around
      lookAt(-4, 0);
      setTimeout(() => lookAt(4, -2), 800);
      setTimeout(() => lookAt(0, 2), 1600);
      setTimeout(() => lookAt(0, 0), 2400);
    } else if (idle > 40000 && idleStage === 1 && !override) {
      idleStage = 2; // doze off
      idleAsleep = true;
      setOverride('sleep');
      talk('zzz...', { ms: 2500 });
    }
  }, 1000);

  // ---- 2) Docking: glide into the FAQ slot while the FAQ is on screen ----------------------------------------
  const slot = document.querySelector<HTMLElement>('[data-bot-slot]');
  const faq = document.querySelector<HTMLElement>('#faq');
  const askRoot = document.querySelector<HTMLElement>('[data-ask]');
  let raf = 0;
  let forceUntil = 0; // keep chasing the slot while the Ask layout animates (it moves without any scroll)
  const cur = { x: 0, y: 0, s: 1 };
  const goal = () => {
    if (!docked || !slot) return { x: 0, y: 0, s: 1 };
    const home = wrap.getBoundingClientRect(); // the wrapper never moves; only the inner layer does
    const r = slot.getBoundingClientRect();
    return { x: r.left - home.left, y: r.top - home.top, s: r.width / home.width };
  };
  const apply = () => {
    move.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0) scale(${cur.s.toFixed(4)})`;
    move.style.setProperty('--inv', (1 / cur.s).toFixed(4)); // lets the bubble cancel the bot's scale
  };
  const tick = () => {
    const g = goal();
    if (reduce.matches) { Object.assign(cur, g); apply(); raf = 0; return; } // reduced motion: jump, don't fly
    const k = 0.14; // easing per frame
    cur.x += (g.x - cur.x) * k; cur.y += (g.y - cur.y) * k; cur.s += (g.s - cur.s) * k;
    if (Math.abs(g.x - cur.x) < 0.3 && Math.abs(g.y - cur.y) < 0.3 && Math.abs(g.s - cur.s) < 0.002 && performance.now() > forceUntil) {
      Object.assign(cur, g);
      apply();
      raf = 0; // settled: the loop stops until the next scroll / resize
      return;
    }
    apply();
    raf = requestAnimationFrame(tick);
  };
  const request = () => { if (!raf) raf = requestAnimationFrame(tick); };
  if (askRoot && slot) {
    new IntersectionObserver(
      ([e]) => {
        docked = e.isIntersecting;
        root.toggleAttribute('data-bot-docked', docked);
        render();
        if (!docked) ['--hrot', '--hx', '--hy'].forEach((v, i) => bot.style.setProperty(v, i ? '0px' : '0deg'));
        refreshHidden();
        request();
      },
      { rootMargin: '-15% 0px -15% 0px' },
    ).observe(askRoot);
    addEventListener('scroll', () => { if (docked || cur.x || cur.y || cur.s !== 1) request(); }, { passive: true });
    addEventListener('resize', request);
  }
  // "Listening": the antenna pulses and the head tilts while a FAQ question is open.
  faq?.querySelectorAll('details').forEach((d) => d.addEventListener('toggle', () => bot.classList.toggle('is-listening', !!faq.querySelector('details[open]'))));

  // ---- Ask Pod: big Pod under the FAQ opens a chat (scripts/bot-ask.ts) --------------------------------------
  const ask = initAsk({
    face: (m) => setOverride(m as Mood | null),
    look: (x, y) => { bot.style.setProperty('--ex', `${x}px`); bot.style.setProperty('--ey', `${y}px`); },
    flag: (name, on) => bot.classList.toggle(name === 'thinking' ? 'is-thinking' : 'is-speaking', on),
    glide: (ms) => { forceUntil = performance.now() + ms; request(); },
    reduce: () => reduce.matches,
  });

  // Curious: while Pod waits in the Ask stage it looks around and tilts its head now and then.
  let tiltTimer = 0;
  setInterval(() => {
    if (!docked || !askRoot || ask?.isOpen() || override || sleeping || reduce.matches || document.hidden) return;
    const look = (x: number, y: number) => { bot.style.setProperty('--ex', `${x}px`); bot.style.setProperty('--ey', `${y}px`); };
    look(-5, -1);
    setTimeout(() => look(5, 1), 900);
    setTimeout(() => look(0, -2), 1800);
    setTimeout(() => look(0, 0), 2600);
    bot.style.setProperty('--tilt', `${Math.random() < 0.5 ? -7 : 7}deg`);
    bot.classList.add('is-tilt');
    clearTimeout(tiltTimer);
    tiltTimer = window.setTimeout(() => bot.classList.remove('is-tilt'), 1500);
  }, 4200);

  // ---- 3) Eyes follow the pointer; hovering Pod makes it happy ------------------------------------------------
  let eyeRaf = 0;
  let eyeReset = 0;
  const look = (px: number, py: number) => {
    cancelAnimationFrame(eyeRaf);
    eyeRaf = requestAnimationFrame(() => {
      const r = bot.getBoundingClientRect();
      const clamp = (n: number) => Math.max(-1, Math.min(1, n));
      const dx = clamp((px - (r.left + r.width / 2)) / (innerWidth / 2));
      const dy = clamp((py - (r.top + r.height / 2)) / (innerHeight / 2));
      const big = docked && !sleeping; // big Pod: the whole head turns toward the pointer, eyes travel further
      bot.style.setProperty('--ex', `${dx * (big ? 9 : 4)}px`);
      bot.style.setProperty('--ey', `${dy * (big ? 6 : 3)}px`);
      bot.style.setProperty('--hrot', big ? `${dx * 9}deg` : '0deg');
      bot.style.setProperty('--hx', big ? `${dx * 6}px` : '0px');
      bot.style.setProperty('--hy', big ? `${dy * 4}px` : '0px');
    });
  };
  if (!reduce.matches) {
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && finePointer.matches) look(e.clientX, e.clientY); }, { passive: true });
    addEventListener('pointerdown', (e) => { // touch: glance toward the last tap, then relax
      if (e.pointerType === 'mouse') return;
      look(e.clientX, e.clientY);
      clearTimeout(eyeReset);
      eyeReset = window.setTimeout(() => look(innerWidth / 2, innerHeight / 2), 900);
    }, { passive: true });
  }
  bot.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; render(); } });
  bot.addEventListener('pointerleave', () => { hover = false; render(); });

  // ---- 4) Click: a friendly reply, then increasingly silly reactions if you keep clicking ----------------------
  const lines: Record<Base, string> = {
    hello: "Hi! I'm Pod, the TechPod bot.",
    code: 'We build with Next.js, Python, AWS and more.',
    spark: 'AI, automation and cloud, all in one team.',
    star: 'Fresh from our studio!',
    dollar: 'Fixed price, a team, or ongoing support. Your pick.',
    heart: 'Thanks for stopping by!',
    wink: 'Tell us about your project!',
    question: "Pick a question, I'm listening.",
    cloud: 'Cloud that scales quietly.',
  };
  const ctaFor = (m: Base): Cta => (m === 'wink' ? undefined : m === 'hello' ? { label: 'See our work', href: '#projects' } : { label: 'Start a project', href: '#contact' });

  let burst = 0;
  let lastClick = 0;
  let sleeping = false;
  let sleepTimer = 0;

  const react = (mood: Mood, text: string, sound: Emote, ms: number) => {
    setOverride(mood, ms);
    talk(text, { speech: true, ms: 1800 });
    emote(sound);
    buzz(mood === 'dizzy' ? [20, 40, 20] : mood === 'squint' ? [10, 20, 10, 20, 10] : 10);
  };
  const fallAsleep = () => {
    sleeping = true;
    setOverride('sleep');
    talk('I need a nap... zzz', { speech: true, ms: 2600 });
    emote('yawn');
    sleepTimer = window.setTimeout(() => wakeUp(false), 6500);
  };
  const wakeUp = (poked: boolean) => {
    clearTimeout(sleepTimer);
    sleeping = false;
    burst = 0;
    setOverride(null);
    wave();
    emote('wake');
    buzz(25);
    talk(poked ? 'Huh? I am up, I am up!' : 'Ahh, that was a good nap!', { speech: true, ms: 2200 });
  };

  bot.addEventListener('click', () => {
    if (sleeping) { wakeUp(true); hop(); return; }
    if (docked && ask && !ask.isOpen()) { wave(); hop(); ask.open(); return; } // big Pod under the FAQ: click opens the chat
    const now = performance.now();
    burst = now - lastClick < 1800 ? burst + 1 : 1; // clicks close together build up a "burst"
    lastClick = now;
    hop();
    if (burst >= 8) { fallAsleep(); return; }
    if (burst >= 6) { react('squint', 'Okay, okay! That tickles!', 'squeak', 1600); return; }
    if (burst >= 4) { react('dizzy', 'Whoa... easy there!', 'dizzy', 2000); return; }
    if (burst === 3) { react('spark', 'Beep boop!', 'beep', 1200); return; }
    if (burst === 2) { react('laugh', 'Hehe!', 'giggle', 1200); return; }
    buzz(12);
    // First click: a context-aware line, an EVE-like "woo-ooh", and a call to action for this section.
    wave();
    emote('hello');
    talk(lines[base], { speech: true, voice: true, cta: ctaFor(base), ms: 5200, delay: 420 });
  });

  // First impression: a short hello after load (desktop, motion allowed).
  if (!reduce.matches && !small.matches) setTimeout(() => { wave(); talk(sections[0].say); }, 1400);
  addEventListener('load', request);
}

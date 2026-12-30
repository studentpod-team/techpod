// "Ask Pod": the chat panel under the FAQ. For now it answers a set of ready-made questions (rendered by
// features/faq/Faq.astro as [data-ask-q] buttons). To plug in a real AI later, replace `answerFor()` with a call to
// your endpoint (keep it returning { text, cta? }); the typing, thinking state and Pod's reactions stay as they are.
import { blip, emote, isMuted, toggleMuted } from './bot-sound';

export type AskApi = {
  face: (mood: string | null) => void; // temporary eyes (null = back to the section's face)
  look: (x: number, y: number) => void; // eye direction in px
  flag: (name: 'thinking' | 'speaking', on: boolean) => void; // antenna pulse / moving mouth
  glide: (ms: number) => void; // keep Pod chasing its slot while the layout animates
  reduce: () => boolean; // prefers-reduced-motion
};

type Answer = { text: string; cta?: { label: string; href: string } };
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function initAsk(api: AskApi) {
  const root = document.querySelector<HTMLElement>('[data-ask]');
  const panel = root?.querySelector<HTMLElement>('[data-ask-panel]');
  const log = root?.querySelector<HTMLElement>('[data-ask-log]');
  const openBtn = root?.querySelector<HTMLButtonElement>('[data-ask-open]');
  const closeBtn = root?.querySelector<HTMLButtonElement>('[data-ask-close]');
  const muteBtn = root?.querySelector<HTMLButtonElement>('[data-ask-mute]');
  const chips = [...(root?.querySelectorAll<HTMLButtonElement>('[data-ask-q]') ?? [])];
  const more = root?.querySelector<HTMLElement>('[data-ask-more]');
  if (!root || !panel || !log || !openBtn || !closeBtn || !more) return null;

  const SHOWN = 5; // suggestions visible at once; asked ones are replaced by the next unasked
  let busy = false;
  const asked = new Set<HTMLButtonElement>();

  const answerFor = (chip: HTMLButtonElement): Answer => ({
    text: chip.dataset.a ?? '',
    cta: chip.dataset.ctaHref ? { label: chip.dataset.ctaLabel ?? 'Learn more', href: chip.dataset.ctaHref } : undefined,
  });

  const refresh = () => {
    let shown = 0;
    for (const c of chips) {
      const show = !asked.has(c) && shown < SHOWN;
      c.hidden = !show;
      if (show) shown++;
    }
    more.hidden = shown > 0;
  };

  const add = (role: 'pod' | 'you') => {
    const m = document.createElement('div');
    m.className = `msg msg--${role}`;
    const p = document.createElement('p');
    m.append(p);
    log.append(m);
    log.scrollTop = log.scrollHeight;
    return { m, p };
  };

  // Types text into a paragraph. Babble sound only for the first few letters so long answers stay pleasant.
  const type = async (p: HTMLElement, text: string) => {
    if (api.reduce()) { p.textContent = text; return; }
    api.flag('speaking', true);
    for (let i = 0; i < text.length; i++) {
      p.textContent += text[i];
      if (i < 24 && i % 3 === 0 && text[i] !== ' ') blip(text[i]);
      if (i % 8 === 0) log.scrollTop = log.scrollHeight;
      await sleep(16);
    }
    api.flag('speaking', false);
  };

  const pod = async (text: string, cta?: Answer['cta']) => {
    log.setAttribute('aria-busy', 'true'); // screen readers announce the finished message, not every letter
    const { m, p } = add('pod');
    await type(p, text);
    if (cta) {
      const a = document.createElement('a');
      a.className = 'ask__link';
      a.href = cta.href;
      a.textContent = `${cta.label} →`;
      m.append(a);
    }
    log.setAttribute('aria-busy', 'false');
    log.scrollTop = log.scrollHeight;
  };

  const ask = async (chip: HTMLButtonElement) => {
    if (busy) return;
    busy = true;
    asked.add(chip);
    refresh();
    add('you').p.textContent = chip.textContent ?? '';
    // Thinking: antenna pulses, eyes glance up and to the side, three dots.
    const think = add('pod');
    think.m.classList.add('msg--think');
    think.p.innerHTML = '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    api.flag('thinking', true);
    api.face('spark');
    api.look(-4, -3);
    await sleep(api.reduce() ? 250 : 700 + Math.random() * 500);
    think.m.remove();
    api.flag('thinking', false);
    api.look(0, 0);
    const a = answerFor(chip);
    await pod(a.text, a.cta);
    api.face('laugh');
    setTimeout(() => api.face(null), 1400);
    if (more.hidden === false) await pod("That's everything I know for now. Want to talk to a person?", { label: 'Start a project', href: '#contact' });
    busy = false;
  };
  chips.forEach((c) => c.addEventListener('click', () => void ask(c)));

  // ---- open / close ----------------------------------------------------------------------------------------
  let greeted = false;
  const open = () => {
    if (root.classList.contains('is-open')) return;
    root.classList.add('is-open');
    openBtn.setAttribute('aria-expanded', 'true');
    api.glide(1100); // Pod slides to the left half as the grid animates
    emote('hello');
    refresh();
    if (!greeted) { greeted = true; void pod("Hi! I'm Pod. Pick a question below and I'll answer it."); }
    setTimeout(() => panel.focus({ preventScroll: true }), 500);
  };
  const close = () => {
    if (!root.classList.contains('is-open')) return;
    root.classList.remove('is-open');
    openBtn.setAttribute('aria-expanded', 'false');
    api.glide(1100);
    openBtn.focus({ preventScroll: true });
  };
  const syncMute = () => {
    if (!muteBtn) return;
    const m = isMuted();
    muteBtn.setAttribute('aria-pressed', String(m));
    muteBtn.setAttribute('aria-label', m ? 'Unmute Pod sounds' : 'Mute Pod sounds');
    muteBtn.textContent = m ? 'Muted' : 'Sound on';
  };
  muteBtn?.addEventListener('click', () => { toggleMuted(); syncMute(); });
  syncMute();

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  refresh();

  return { open, close, isOpen: () => root.classList.contains('is-open') };
}

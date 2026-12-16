// Single edit point for site-wide content and page copy. Social URLs are still PLACEHOLDERS.
const whatsapp = '6582216648'; // digits only, with country code

export const site = {
  name: 'TechPod',
  lang: 'en',
  title: 'TechPod — Software & Digital Studio',
  description: 'TechPod designs and builds websites, apps and AI-powered software.',
  /** Optional absolute-or-root path to a 1200x630 image in /public, e.g. '/og.png'. Adds og:image + large Twitter card. */
  ogImage: undefined as string | undefined,
  cta: { label: 'Start a Project', href: '#contact' },
  nav: [
    { label: 'Home', href: '#top' },
    { label: 'Services', href: '#services' },
    { label: 'Projects', href: '#projects' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ],
  contact: {
    email: 'studentpodbiz@gmail.com',
    whatsapp,
    phone: '+65 8221 6648',
  },
  // All social URLs are placeholders. WhatsApp is derived from contact.whatsapp.
  socials: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
    { label: 'Instagram', href: 'https://www.instagram.com/' },
    { label: 'Facebook', href: 'https://www.facebook.com/' },
    { label: 'TikTok', href: 'https://www.tiktok.com/' },
    { label: 'WhatsApp', href: `https://wa.me/${whatsapp}` },
  ],
  copy: {
    hero: {
      eyebrow: 'Software & Digital Solutions',
      lead: 'We design and build websites, mobile apps and AI software for ambitious businesses.',
      primary: 'View Projects',
      secondary: 'Get in Touch',
    },
    about: {
      statement:
        'We are a software studio that believes great products are simple, fast and carefully made. We partner with founders and teams to design, build and launch digital products they are proud of.',
      reasons: [
        { title: 'Craft over volume', text: 'A small, senior team. Every detail is considered before it ships.' },
        { title: 'Clear communication', text: 'Plain language, steady updates and no surprises on scope or cost.' },
        { title: 'Built to last', text: 'Fast, accessible, maintainable software that grows with your business.' },
      ],
    },
    contact: {
      lead: 'Tell us about your project. We usually reply within one business day.',
    },
  },
} as const;

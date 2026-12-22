// Single edit point for site-wide content and page copy. Social URLs are still PLACEHOLDERS.
const whatsapp = '6582216648'; // digits only, with country code

export const site = {
  name: 'TechPod',
  lang: 'en',
  title: 'Custom Software & AI Automation in Singapore | TechPod',
  description: 'TechPod builds custom software, AI solutions, business automation, cloud infrastructure and application security for growing businesses in Singapore.',
  /** Optional absolute-or-root path to a 1200x630 image in /public, e.g. '/og.png'. Adds og:image + large Twitter card. */
  ogImage: '/og.png' as string | undefined,
  cta: { label: 'Start a Project', href: '/#contact' },
  nav: [
    { label: 'Home', href: '/#top' },
    { label: 'Services', href: '/#services' },
    { label: 'Projects', href: '/#projects' },
    { label: 'Team', href: '/#team' },
    { label: 'Pricing', href: '/#pricing' },
    { label: 'About', href: '/#about' },
    { label: 'Contact', href: '/#contact' },
    { label: 'FAQ', href: '/#faq' },
  ],
  contact: {
    email: 'hello@studentpod.co',
    whatsapp,
    phone: '+65 8221 6648',
    /** Form backend URL: our own route, src/pages/api/contact.ts. Empty = the form opens the visitor's email app instead. */
    formEndpoint: '/api/contact',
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
      eyebrow: 'Software, AI, cloud & security in Singapore',
      headline: ['Build.', 'Automate.', 'Scale.'],
      lead: 'TechPod is a technology partner for custom software, AI agents, workflow automation, cloud infrastructure and application security, serving businesses in Singapore.',
      note: 'Experienced professionals and emerging talent, building together.',
      primary: 'See our work',
      secondary: 'Start a project',
    },
    about: {
      statement:
        'We are a software studio that believes great products are simple, fast and carefully made. We partner with founders and teams to design, build and launch digital products they are proud of.',
      reasons: [
        { title: 'Senior-led, fresh-minded', text: 'Experienced professionals lead every project, with newcomers and interns learning and contributing beside them.' },
        { title: 'Clear communication', text: 'Plain language, steady updates and no surprises on scope or cost.' },
        { title: 'Built to last', text: 'Fast, accessible, maintainable software that grows with your business.' },
      ],
    },
    team: {
      eyebrow: 'Our team',
      title: 'Grow with us.',
      statement: 'We open the door to interns and newcomers, and pair them with experienced professionals on real work.',
      cards: [
        { title: 'Experience leads', text: 'Senior professionals set direction, standards and quality on every project.' },
        { title: 'Fresh talent contributes', text: 'Interns and newcomers bring energy, new ideas and the latest tools, and get real responsibility.' },
        { title: 'Better for you', text: 'You get a motivated, well-guided team, and we keep building the next generation of local tech talent.' },
      ],
      cta: { label: 'Talk to our team', href: '/#contact' },
    },
    tech: {
      label: 'What we work with',
      rows: [
        ['Next.js', 'React', 'Vite', 'Astro', 'React Native', 'Tailwind CSS', 'TypeScript', 'JavaScript', 'Python', 'FastAPI', 'Node.js'],
        ['Gemini', 'OpenAI', 'TensorFlow', 'Ollama', 'AWS', 'Vercel', 'Cloudflare', 'GoDaddy', 'Supabase', 'PostgreSQL', 'GitHub', 'Bitbucket'],
      ],
    },
    faq: [
      { q: 'What does TechPod do?', a: 'We build custom software, AI solutions, business automation and cloud infrastructure for growing businesses. In practice that means web and mobile apps, AI agents and assistants, automated workflows, the cloud setup that keeps it all running, and the security that protects it.' },
      { q: 'Can you build AI agents and automate our processes?', a: 'Yes. We build AI agents and agentic workflows, assistants and chatbots, document processing, and integrations that connect your existing systems so repetitive work runs on its own.' },
      { q: 'Do you also handle cloud and DevOps?', a: 'Yes. We design cloud architecture, deploy and migrate applications, set up CI/CD pipelines, and maintain and optimise the infrastructure with security built in, so it stays reliable and scalable.' },
      { q: 'Do you handle security?', a: 'Yes, application and cloud security: secure code review, vulnerability assessment, cloud hardening, secure deployment pipelines and data protection. We do not offer penetration testing or security monitoring, and can introduce a licensed provider if you need them.' },
      { q: 'How does a project work?', a: 'We start by understanding your goals and agreeing the scope. Then we design, build and launch in clear milestones, with regular updates along the way, and stay available for support afterwards.' },
      { q: 'How much does it cost?', a: 'Fixed-scope projects start from S$1,800. Larger products, AI and cloud work, and ongoing teams are quoted after we understand what you need. See the engagement models above, or tell us about your project.' },
      { q: 'Can you work with our existing systems?', a: 'Yes. We integrate with the tools and platforms you already use, and can modernise or migrate older systems step by step instead of rebuilding everything at once.' },
      { q: 'Do you offer support after launch?', a: 'Yes. Our Ongoing Support model covers maintenance, monitoring, cloud cost and performance tuning, and continuous improvements.' },
      { q: 'How do we get started?', a: 'Send us a short description of your project through the contact form, email or WhatsApp. We will come back to you to talk through the next steps.' },
    ],
    contact: {
      lead: 'Tell us about your project. We usually reply within one business day.',
    },
  },
} as const;

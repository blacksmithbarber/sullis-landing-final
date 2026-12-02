/* Sullis pricing — the ONE source for prices, tokens and pricing links.
   Used by the home #pricing section and the Venture plans block (/venture/#plans).
   Do not hard-code any of these values in markup. */
(() => {
  const SIGNIN_FREE = 'https://sullis.ai/auth/signin?platform=venture&redirect=%2Fhome';
  const SIGNIN_UPGRADE = 'https://sullis.ai/auth/signin?platform=venture&redirect=%2Fsettings%2Fupgrade';
  const STUDIO_CALL = 'https://sullis.ai/contact-sales'; // TODO(confirm call-booking URL): swap for the booking link once it exists

  window.SullisPricing = {
    currency: 'USD',
    symbol: '$',
    annualChip: 'Save 20%',

    urls: {
      freeSignup: SIGNIN_FREE,
      upgrade: SIGNIN_UPGRADE,
      manage: 'https://sullis.ai/settings/upgrade',
      studioCall: STUDIO_CALL,
      venturePlans: '/venture/#plans',
    },

    // Sullis Venture plans. `monthly` and `annual` are list prices; per-month annual = Math.round(annual / 12).
    plans: [
      {
        id: 'free', name: 'Free',
        description: 'See research quality before you spend anything.',
        monthly: 0, annual: 0,
        tokens: 50,
        forLabel: 'First look',
        includes: ['Monthly token allowance for a first look', 'All venture apps', 'Full sources and Quality Certificate'],
        cta: { label: 'Get started free', href: SIGNIN_FREE },
      },
      {
        id: 'basic', name: 'Basic',
        description: 'For a founder validating one idea with room to iterate.',
        monthly: 99, annual: 950,
        tokens: 500,
        forLabel: 'Solo founders',
        includes: ['Monthly token allowance', 'All venture apps', 'Full sources and Quality Certificate', 'Email support'],
        cta: { label: 'Subscribe to Basic', href: SIGNIN_UPGRADE },
      },
      {
        id: 'pro', name: 'Pro', recommended: true,
        description: 'For running the full journey, or several ideas in parallel.',
        monthly: 249, annual: 2388,
        tokens: 2000,
        forLabel: 'Active venture teams',
        includes: ['Monthly token allowance that covers the guided journey', 'All venture apps', 'Full sources and Quality Certificate', 'Priority support'],
        cta: { label: 'Subscribe to Pro', href: SIGNIN_UPGRADE },
      },
    ],

    // Sullis Studio: never a price, always a call.
    studio: {
      eyebrow: 'Sullis Studio · for portfolios and studios',
      title: 'Priced for your program.',
      sub: 'Every portfolio runs differently. In a 30-minute call we scope token volume, onboarding and terms with you.',
      includes: ['Every venture on the same gates', 'Gate packs, scorecards and a portfolio board', 'Custom token volume and a direct support channel'],
      cta: { label: 'Book a call', href: STUDIO_CALL },
      // TODO(confirm reply time): drop the second sentence if "one business day" is not confirmed
      note: 'No quote forms. A person replies within one business day.',
      band: 'Running a portfolio or a studio? Studio is priced per program.',
    },

    tokens: [
      { title: 'One balance for every app', text: 'Every venture app draws from the same monthly allowance.' },
      { title: 'Spend where the research is', text: 'Bigger research steps use more tokens.' },
      { title: 'Your plan refills monthly', text: 'The allowance resets each billing month.' },
      // TODO(confirm): rollover of unused tokens, top-up packs and their prices; add a fourth column only once confirmed
    ],

    faq: [
      { q: 'Can I change or cancel my plan?', a: 'Yes, any time from Settings > Upgrade.' },
      { q: 'Is there a discount for paying yearly?', a: 'Yes. Annual billing saves about 20% on Basic and Pro.' },
      { q: 'How does Studio pricing work?', a: 'Studio is set up per program. Book a call and we’ll scope it with you.' },
      // TODO(confirm): "What is a token?"  — answer not confirmed, keep hidden
      // TODO(confirm): "What happens when I run out of tokens?" — answer not confirmed, keep hidden
    ],
  };
})();

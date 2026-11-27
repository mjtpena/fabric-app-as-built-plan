import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'As-Built Plan: roadmap promises versus shipped reality',
  persona: 'demo-lead',
  scenes: [
    {
      id: 'hook',
      say: [
        'In January a roadmap reads like a clean architectural blueprint; by December nobody agrees what actually shipped.',
        'As-Built Plan lays a translucent tracing-vellum delivery sheet directly over the frozen January cyanotype.',
        'Shipped rooms sit flush, slipped items cast amber redline displacement vectors, and late additions appear as pencilled annexes.',
      ],
      async run(h) {
        await h.goto('/', 'demo-lead');
        await h.pause(2200);
      },
    },
    {
      id: 'vellum-peel',
      say: [
        'Pulling the vellum peel slider reveals the original January commitment underneath and slides the as-built reality back over it.',
      ],
      async run(h) {
        await h.fill(h.page.getByTestId('vellum-slider'), '35');
        await h.pause(1200);
        await h.fill(h.page.getByTestId('vellum-slider'), '90');
        await h.pause(1200);
      },
    },
    {
      id: 'lenses',
      say: [
        'Switching to the Slip lens highlights the worst displacement vectors across quarterly wings.',
        'The Churn lens separates late-added annexes from revised baseline commitments.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Slip/ }));
        await h.pause(1400);
        await h.click(h.page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Churn/ }));
        await h.pause(1400);
      },
    },
    {
      id: 'today-focus',
      say: [
        'The Today panel ranks the largest slips, at-risk in-progress checkpoints, silent scope drops, and scope creep share.',
        'Selecting an item focuses it on the blueprint and opens its exact promised date, ship date, and revision trail.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('button', { name: /slipped/i }).first());
        await h.pause(1800);
      },
    },
    {
      id: 'view-as',
      say: [
        'Product leads can toggle between the full organisation view and an individual item owner perspective.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('radiogroup', { name: /View as/i }).getByRole('radio', { name: /Owner/ }));
        await h.pause(1100);
        await h.click(h.page.getByRole('radiogroup', { name: /View as/i }).getByRole('radio', { name: /Lead/ }));
        await h.pause(900);
      },
    },
    {
      id: 'dispatcher',
      say: [
        'Once the promise set is locked, every date shift, descope, or cancellation flows through the Dispatcher with a recorded reason.',
        'Items withdrawn at least twenty-eight days before quarter end with a reason are reported separately instead of hiding quietly.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('link', { name: 'Dispatcher' }));
        await h.pause(2000);
      },
    },
    {
      id: 'reliability',
      say: [
        'The Reliability report shows the honest kept rate with and without late additions, plus Brier calibration across confidence buckets.',
        'Each team also gets its geometric-mean planning-fallacy multiplier for next year’s estimates—built on Microsoft Fabric.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('link', { name: 'Reliability' }));
        await h.pause(2400);
      },
    },
  ],
};

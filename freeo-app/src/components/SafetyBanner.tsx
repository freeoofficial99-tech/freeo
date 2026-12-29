import { ShieldCheck } from 'lucide-react';

export default function SafetyBanner() {
  return (
    <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
      <h3 className="mb-2 flex items-center gap-2 font-semibold">
        <ShieldCheck className="size-5 shrink-0" aria-hidden />
        Stay safe during handover
      </h3>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        <li>Meet in a public spot or at the security gate, in daylight.</li>
        <li>Never pay, by UPI or for delivery. Everything on Freeo is free.</li>
        <li>Bring someone along for large or heavy items.</li>
        <li>Never share OTPs, ID copies or bank details.</li>
      </ul>
    </section>
  );
}

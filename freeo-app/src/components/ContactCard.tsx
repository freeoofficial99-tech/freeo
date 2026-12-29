import { MessageCircle, Phone } from 'lucide-react';
import { getPhoneLink, getWhatsAppLink } from '@/lib/utils';
import SafetyBanner from './SafetyBanner';

interface ContactCardProps {
  name: string;
  phone?: string | null;
  pickupInstructions?: string | null;
}

/** Private details, shown only to the giver and the one approved requester. */
export default function ContactCard({ name, phone, pickupInstructions }: ContactCardProps) {
  return (
    <div className="space-y-3">
      <SafetyBanner />
      <section className="rounded-xl border border-primary/40 bg-hero p-4">
        <h3 className="font-semibold">Contact {name}</h3>
        {phone ? (
          <>
            <p className="mb-3 mt-1 text-lg">{phone}</p>
            <div className="flex gap-2">
              <a href={getPhoneLink(phone)} className="btn btn-primary flex-1 px-3">
                <Phone className="size-4" aria-hidden />
                Call
              </a>
              <a href={getWhatsAppLink(phone)} target="_blank" rel="noopener noreferrer" className="btn btn-outline flex-1 px-3">
                <MessageCircle className="size-4" aria-hidden />
                WhatsApp
              </a>
            </div>
          </>
        ) : (
          <p className="mt-1 text-text-muted">{name} hasn&apos;t added a phone number.</p>
        )}
        {pickupInstructions && (
          <div className="mt-4 border-t border-primary/25 pt-3">
            <h4 className="font-semibold">Pickup instructions</h4>
            <p className="mt-1 whitespace-pre-line">{pickupInstructions}</p>
          </div>
        )}
      </section>
    </div>
  );
}

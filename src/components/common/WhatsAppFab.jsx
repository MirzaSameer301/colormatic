import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '@/utils/whatsapp';

export function WhatsAppFab() {
  const href = buildWhatsAppUrl(
    'Assalam-o-Alaikum ColorMatic! I would like help with a custom printing order.'
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ColorMatic on WhatsApp"
      className="fixed bottom-4 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white shadow-elevated transition-transform duration-200 hover:-translate-y-0.5 hover:bg-plum"
    >
      <MessageCircle className="h-5 w-5 text-white" aria-hidden="true" />
      <span className="hidden text-white sm:inline">WhatsApp</span>
    </a>
  );
}

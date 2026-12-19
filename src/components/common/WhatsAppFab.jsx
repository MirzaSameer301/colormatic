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
      className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#246A49] px-4 text-sm font-medium text-white shadow-elevated transition-transform duration-200 hover:scale-[1.03] hover:bg-[#1E583C] focus-visible:outline-[#246A49]"
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}

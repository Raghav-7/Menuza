import type { ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const SearchIcon = () => <Icon><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></Icon>;
export const CloseIcon = () => <Icon><path d="M6 6l12 12M18 6 6 18" /></Icon>;
export const PlusIcon = () => <Icon><path d="M12 5v14M5 12h14" /></Icon>;
export const MinusIcon = () => <Icon><path d="M5 12h14" /></Icon>;
export const ChevronIcon = () => <Icon><path d="m9 5 7 7-7 7" /></Icon>;
export const StarIcon = () => <Icon><path d="m12 3.500 2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.800Z" /></Icon>;
export const PinIcon = () => <Icon><path d="M12 21s7-6.2 7-11.2A7 7 0 0 0 5 9.800C5 14.8 12 21 12 21Z" /><circle cx="12" cy="10" r="2.4" /></Icon>;
export const PhoneIcon = () => <Icon><path d="M6.5 3.500h3l1.5 4-2 1.500a11 11 0 0 0 6 6l1.5-2 4 1.500v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.700a2 2 0 0 1 2-2.200Z" /></Icon>;
export const WhatsAppIcon = () => <Icon><path d="M3.5 20.5 4.8 16A8.7 8.7 0 1 1 8 19.200Z" /><path d="M9 8.200c-.6 3 3.6 7.2 6.7 6.700l.4-1.7-2-.9-.9 1c-1-.5-2-1.5-2.5-2.500l1-.9-.9-2Z" fill="currentColor" stroke="none" /></Icon>;

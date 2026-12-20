// پک استیکرهای متنی جهانگیری — طراحی گرادیانی با متن فارسی درشت

export interface StickerDef {
  id: string;
  text: string;
  emoji: string;
  from: string;
  to: string;
}

export const STICKERS: StickerDef[] = [
  { id: 'yow', text: 'ایول', emoji: '🔥', from: '#f97316', to: '#ef4444' },
  { id: 'tashakor', text: 'دمت گرم', emoji: '👌', from: '#3b82f6', to: '#6366f1' },
  { id: 'fadat', text: 'فدات', emoji: '🙏', from: '#ec4899', to: '#a855f7' },
  { id: 'eshghi', text: 'عشقی', emoji: '😍', from: '#f43f5e', to: '#fb7185' },
  { id: 'khaste', text: 'خسته نباشی', emoji: '☕', from: '#0ea5e9', to: '#14b8a6' },
  { id: 'bos', text: 'بوس بهت', emoji: '💋', from: '#e11d48', to: '#f472b6' },
  { id: 'merami', text: 'خیلی با مرامی', emoji: '🤝', from: '#f59e0b', to: '#f97316' },
  { id: 'nemiam', text: 'امروز نمیام', emoji: '🛋️', from: '#64748b', to: '#475569' },
  { id: 'hesnis', text: 'حسش نیست', emoji: '😮‍💨', from: '#8b5cf6', to: '#6d28d9' },
  { id: 'namoos', text: 'ناموسن مردی', emoji: '💯', from: '#059669', to: '#10b981' },
  { id: 'bado', text: 'بدو کار داریم', emoji: '⏰', from: '#dc2626', to: '#f97316' },
  { id: 'mamnon', text: 'ممنونم', emoji: '🌹', from: '#db2777', to: '#f472b6' },
  { id: 'afarin', text: 'آفرین', emoji: '🌟', from: '#d97706', to: '#fbbf24' },
  { id: 'khoshgozasht', text: 'خوش گذشت', emoji: '😄', from: '#0891b2', to: '#22d3ee' },
];

export function stickerById(id: string): StickerDef | undefined {
  return STICKERS.find((s) => s.id === id);
}

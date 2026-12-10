/**
 * The site's one button style set, used by every button and button-looking link.
 * Built on Glaze's buttonVariants at build time (no React in the browser).
 * The look matches the top bar: 48px pills, 600 weight, centred text.
 *
 * Tones:
 *   primary   – dark pill, the main action (book, send)
 *   secondary – white pill with a thin border (call, maps, menu toggle)
 *   ghost     – no fill until hover (menu links)
 *   whatsapp  – secondary with the WhatsApp-green icon
 * Sizes:
 *   md   – text button
 *   icon – 48px round icon button
 *   fab  – 52px round floating button
 */
import { buttonVariants } from '@amit-kap/glaze/components/button';
import { cn } from '@amit-kap/glaze/lib/utils';

export type BtnTone = 'primary' | 'secondary' | 'ghost' | 'whatsapp';
export type BtnSize = 'md' | 'icon' | 'fab';

const variant = { primary: 'default', secondary: 'outline', ghost: 'ghost', whatsapp: 'outline' } as const;

const base = 'shrink max-w-full h-auto min-h-12 rounded-full gap-2.5 font-strong whitespace-normal wrap-anywhere text-center';

const sizes: Record<BtnSize, string> = {
  md: 'px-6 py-2',
  icon: 'size-12 shrink-0 p-0',
  fab: 'size-13 shrink-0 p-0',
};

const secondary = 'bg-card text-foreground border-foreground/20 hover:bg-secondary hover:text-foreground';
const tones: Record<BtnTone, string> = {
  primary: 'text-primary-foreground',
  secondary,
  ghost: 'text-foreground hover:bg-secondary',
  // #128c7e: WhatsApp's own green, 4.1:1 on white (the icon needs 3:1).
  whatsapp: cn(secondary, '[&_svg]:text-[#128c7e]'),
};

export const btn = (tone: BtnTone = 'primary', size: BtnSize = 'md', extra?: string) =>
  cn(buttonVariants({ variant: variant[tone], size: size === 'md' ? 'lg' : 'icon-lg' }), base, sizes[size], tones[tone], extra);

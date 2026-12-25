'use client';
// Small shared pieces of the visor: media queries, dialog behaviour, buttons, keys, places.
import { useCallback, useEffect, useRef, useSyncExternalStore, type ComponentProps, type RefObject } from 'react';
import { useIsPresent } from 'framer-motion';
import { sites, type Place } from '../world';

export const drift = [0.16, 1, 0.3, 1] as const;

export interface PlaceInfo { id: Place; name: string; sign: string; blurb: string; color: string }
export const places: PlaceInfo[] = [
  { id: 'crash', name: 'The Crash Site', sign: 'LANDFALL', blurb: 'Where the ship came to rest', color: '#eaf4ff' },
  { id: 'ship', name: 'The Ship', sign: 'ABOARD', blurb: 'Up the ramp and through the hatch', color: '#eaf4ff' },
  { id: 'wilds', name: 'Open Ground', sign: 'UNMAPPED', blurb: 'Dust, rock and a long view', color: '#eaf4ff' },
  ...sites.map(({ id, name, sign, blurb, color }) => ({ id, name, sign, blurb, color })),
];
export const placeInfo = (id: Place) => places.find((p) => p.id === id) ?? places[0];

/** Live media query; false while rendering on the server. */
export function useMedia(query: string) {
  const sub = useCallback((f: () => void) => { const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [query]);
  return useSyncExternalStore(sub, () => matchMedia(query).matches, () => false);
}
export const useCoarse = () => useMedia('(pointer: coarse)');

/** A button that lets go of focus after a mouse or touch press, so Space keeps meaning "jump". Keyboard users keep their focus. */
export function Btn({ onClick, className = '', ...rest }: ComponentProps<'button'>) {
  return <button type="button" {...rest} className={className} onClick={(e) => { if (e.detail > 0) e.currentTarget.blur(); onClick?.(e); }} />;
}
export function Key({ children }: { children: string }) { return <kbd className="sw-key">{children}</kbd>; }

const scroll: Record<string, number> = { ArrowDown: 60, ArrowUp: -60, PageDown: 320, PageUp: -320 };
/**
 * Keyboard and focus handling for a dialog: moves focus in, keeps Tab inside, gives focus back, and closes on Escape or `closeKey`.
 * Other keys never reach the player behind it. Keyup is left alone so a key held while it opened is still released.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, closeKey: string, onClose: () => void) {
  const live = useIsPresent(); // false while the closing animation plays
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const el = ref.current; if (!live || !el) return;
    const before = document.activeElement;
    el.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape' || e.key.toLowerCase() === closeKey) {
        e.preventDefault();
        if (!e.repeat) close.current(); // holding the key that opened it must not close it
      } else if (e.key === 'Tab') {
        const all = [...el.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
        if (!all.length) return e.preventDefault();
        const at = document.activeElement, first = all[0], last = all[all.length - 1], inside = el.contains(at) && at !== el;
        if (e.shiftKey ? !inside || at === first : at === last || !el.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      } else if (scroll[e.key]) { // focus rests on the dialog, not on the part that scrolls
        e.preventDefault();
        el.querySelector('[data-lenis-prevent]')?.scrollBy({ top: scroll[e.key] });
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      if (before instanceof HTMLElement && before !== document.body && before.isConnected) before.focus({ preventScroll: true });
      else if (el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    };
  }, [live, closeKey, ref]);
}

export function CloseButton({ onClick, label, k }: { onClick: () => void; label: string; k: string }) {
  return (
    <Btn onClick={onClick} aria-label={label} className="sw-close">
      <span className="sw-fine"><Key>{k}</Key></span>
      <svg aria-hidden width="22" height="22" viewBox="0 0 22 22"><path d="M4 4 L18 18 M18 4 L4 18" /></svg>
    </Btn>
  );
}

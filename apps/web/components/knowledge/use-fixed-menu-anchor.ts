import { type CSSProperties, type RefObject, useCallback, useEffect, useState } from 'react';

const MENU_GAP_PX = 4;
const MENU_MAX_HEIGHT_PX = 176;

export function useFixedMenuAnchor(
  buttonRef: RefObject<HTMLElement | null>,
  open: boolean,
  dismiss: () => void,
) {
  const [style, setStyle] = useState<CSSProperties>({});

  const measure = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) {
      return;
    }
    const right = window.innerWidth - rect.right;
    const fitsBelow = rect.bottom + MENU_GAP_PX + MENU_MAX_HEIGHT_PX <= window.innerHeight;
    setStyle(
      fitsBelow
        ? { right, top: rect.bottom + MENU_GAP_PX }
        : { right, bottom: window.innerHeight - rect.top + MENU_GAP_PX },
    );
  }, [buttonRef]);

  useEffect(() => {
    if (!open) {
      return;
    }
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    return () => {
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [open, dismiss]);

  return { style, measure };
}

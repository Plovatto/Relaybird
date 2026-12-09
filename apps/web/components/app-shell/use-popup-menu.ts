import { type KeyboardEvent, useCallback, useEffect, useId, useRef, useState } from 'react';

const SELECTED_SELECTOR = '[aria-selected="true"]';

export function usePopupMenu<
  TRoot extends HTMLElement = HTMLDivElement,
  TMenu extends HTMLElement = HTMLDivElement,
>(itemSelector: string) {
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [focusLast, setFocusLast] = useState(false);
  const rootRef = useRef<TRoot>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<TMenu>(null);

  const getItems = useCallback(
    () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>(itemSelector) ?? []),
    [itemSelector],
  );

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) {
      buttonRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const items = getItems();
    const selected = items.find((item) => item.matches(SELECTED_SELECTOR));
    (focusLast ? items[items.length - 1] : (selected ?? items[0]))?.focus();
  }, [open, focusLast, getItems]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setFocusLast(event.key === 'ArrowUp');
      setOpen(true);
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<TMenu>) => {
    const items = getItems();
    const index = items.findIndex((item) => item === document.activeElement);
    const move = (target: number) => {
      event.preventDefault();
      items[(target + items.length) % items.length]?.focus();
    };
    switch (event.key) {
      case 'ArrowDown':
        move(index + 1);
        break;
      case 'ArrowUp':
        move(index - 1);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(items.length - 1);
        break;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case 'Tab':
        close(false);
        break;
    }
  };

  const toggle = () => {
    setFocusLast(false);
    setOpen((value) => !value);
  };

  return {
    menuId,
    open,
    close,
    toggle,
    rootRef,
    buttonRef,
    menuRef,
    onButtonKeyDown,
    onMenuKeyDown,
  };
}

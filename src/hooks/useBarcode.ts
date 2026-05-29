import { useEffect, useRef } from 'react';

export const useBarcode = (onScan: (barcode: string) => void) => {
  const bufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore modifier keys
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') {
        return;
      }

      // If active element is a text input, only capture if it's not normal typing
      const activeEl = document.activeElement;
      const isInputFocused = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' || 
        (activeEl as HTMLElement).isContentEditable
      );

      const now = Date.now();
      const timeDiff = now - lastKeyTimeRef.current;
      lastKeyTimeRef.current = now;

      // Enter key marks end of scan
      if (e.key === 'Enter') {
        if (bufferRef.current.length >= 3 && timeDiff < 100) {
          e.preventDefault();
          onScan(bufferRef.current);
          bufferRef.current = '';
        } else {
          bufferRef.current = '';
        }
        return;
      }

      // Hardware scanners typically dump characters in under 30ms.
      // If delay between keys is too long, it's user typing.
      if (timeDiff > 80) {
        // If they are focusing on an input, let them type, don't hijack it.
        // But if they are NOT focusing anywhere, capture it as scanner buffer.
        if (!isInputFocused) {
          bufferRef.current = e.key;
        } else {
          bufferRef.current = '';
        }
      } else {
        // Character came in rapidly, append to scanner buffer
        bufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onScan]);
};

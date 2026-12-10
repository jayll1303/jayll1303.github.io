import React, { useLayoutEffect, useRef } from 'react';

// The native top layer keeps contextual controls clear of the scrolling canvas.
export default function CodeImagePopover({ panel, onClose, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const element = ref.current;
    element.showPopover({ source: panel.opener });
    function position() {
      const viewport = window.visualViewport;
      const left = (viewport?.offsetLeft || 0) + 12;
      const top = (viewport?.offsetTop || 0) + 12;
      const width = viewport?.width || innerWidth;
      const height = viewport?.height || innerHeight;
      element.style.maxHeight = Math.max(120, height - 24) + 'px';
      const rect = element.getBoundingClientRect();
      element.style.left = Math.max(left, Math.min(panel.x, left + width - rect.width - 24)) + 'px';
      element.style.top = Math.max(top, Math.min(panel.y, top + height - rect.height - 24)) + 'px';
    }
    position();
    element.querySelector('button')?.focus({ preventScroll: true });
    window.addEventListener('resize', position);
    window.visualViewport?.addEventListener('resize', position);
    return () => {
      window.removeEventListener('resize', position);
      window.visualViewport?.removeEventListener('resize', position);
    };
  }, [panel]);

  return <div ref={ref} id='code-image-inspector' className='code-image-popover code-image-settings' popover='auto' role='dialog' aria-labelledby='code-image-inspector-title'
    onToggle={event => {
      if (event.newState !== 'closed' || !ref.current?.isConnected || ref.current.matches(':popover-open')) return;
      if (ref.current?.contains(document.activeElement) || document.activeElement === document.body) panel.opener?.focus({ preventScroll: true });
      onClose();
    }}>
    <div className='code-image-popover-heading'><h3 id='code-image-inspector-title'>{({ background: 'Background', code: 'Code style', size: 'Canvas size', options: 'Options' })[panel.kind]}</h3><button type='button' aria-label='Close settings' onClick={() => ref.current.hidePopover()}><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.6' aria-hidden='true'><path d='m6 6 12 12M6 18 18 6'/></svg></button></div>
    {children}
  </div>;
}

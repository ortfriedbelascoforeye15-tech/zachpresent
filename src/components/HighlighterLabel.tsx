import type { CSSProperties, RefObject } from 'react';

interface HighlighterLabelProps {
  children: string;
  className?: string;
  style?: CSSProperties;
  textStyle?: CSSProperties;
  variant?: 'wide' | 'compact' | 'tilted';
  inline?: boolean;
  brushRef?: RefObject<HTMLSpanElement | null>;
  textRef?: RefObject<HTMLSpanElement | null>;
}

const BRUSH_PATHS: Record<'wide' | 'compact' | 'tilted', string> = {
  wide: 'M6 12 C38 6, 108 4, 178 7 C202 8, 224 4, 248 10 L244 23 L251 35 L242 47 C202 52, 134 49, 76 52 C42 54, 15 51, 3 46 L8 33 L2 22 Z',
  compact:
    'M6 11 C46 5, 114 4, 184 7 C212 8, 232 5, 248 11 L243 24 L251 37 L241 48 C198 53, 128 50, 62 52 C32 53, 14 50, 4 45 L9 32 L3 20 Z',
  tilted:
    'M4 13 C46 5, 118 7, 198 6 C220 6, 240 9, 250 14 L245 26 L252 38 L242 48 C196 53, 126 48, 62 52 C32 54, 12 50, 3 44 L8 31 L2 21 Z',
};

export function HighlighterLabel({
  children,
  className = '',
  style,
  textStyle,
  variant = 'wide',
  inline = false,
  brushRef,
  textRef,
}: HighlighterLabelProps) {
  return (
    <span className={`hl-wrap ${className}`} style={style}>
      <span
        ref={brushRef}
        className={inline ? 'hl-brush-inline' : 'hl-brush'}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 254 56"
          preserveAspectRatio="none"
          className="w-full h-full block overflow-visible"
        >
          <path d={BRUSH_PATHS[variant]} fill="#f6f03b" />
        </svg>
      </span>
      <span ref={textRef} className="hl-text" style={textStyle}>
        {children}
      </span>
    </span>
  );
}

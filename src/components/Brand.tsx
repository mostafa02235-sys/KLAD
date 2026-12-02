import { memo } from 'react';
import { mascotSvg, type MascotOptions } from '../brand/mascotSvg';

export const Mascot = memo(function Mascot({ size = 120, float = false, className = '', ...opts }: MascotOptions & { size?: number; float?: boolean; className?: string }) {
  return (
    <span
      className={`mascot ${float ? 'float' : ''} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
      dangerouslySetInnerHTML={{ __html: mascotSvg({ animated: true, ...opts }) }}
    />
  );
});

const LETTERS: [string, string][] = [
  ['K', 'var(--k-coral)'],
  ['L', 'var(--k-orange)'],
  ['A', 'var(--k-lime-deep)'],
  ['D', 'var(--k-blue)'],
];

export function Wordmark({ size = 40, animated = false, mono }: { size?: number; animated?: boolean; mono?: string }) {
  return (
    <span className={`wordmark ${animated ? 'animated' : ''}`} style={{ fontSize: size }} aria-label="KLAD">
      {LETTERS.map(([ch, c], i) => (
        <span key={ch} style={{ color: mono ?? c, animationDelay: `${0.25 + i * 0.09}s` }}>
          {ch}
        </span>
      ))}
    </span>
  );
}

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <span className="logo row" style={{ gap: size * 0.2 }}>
      <Mascot size={size * 1.25} shadow={false} />
      <Wordmark size={size} />
    </span>
  );
}

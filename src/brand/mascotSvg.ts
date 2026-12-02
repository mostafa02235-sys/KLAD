/**
 * KLAD mascot — "Pip", a cheerful layered notebook.
 * Pure string renderer so the same artwork is used by the React UI
 * and by the Node icon generator (scripts/generate-icons.mts).
 */
export type MascotMood = 'happy' | 'wink' | 'wow' | 'sleepy' | 'love';

export interface MascotOptions {
  mood?: MascotMood;
  /** front cover gradient [top, bottom] */
  cover?: [string, string];
  back?: string;
  ribbon?: string;
  /** pupil offset in px (-6..6) for "looking" */
  lookX?: number;
  lookY?: number;
  animated?: boolean;
  shadow?: boolean;
  id?: string;
}

const INK = '#1D2140';

export function mascotSvg(opts: MascotOptions = {}): string {
  const {
    mood = 'happy',
    cover = ['#FFC94D', '#FF8A3D'],
    back = '#7FA6FF',
    ribbon = '#B5E61D',
    lookX = 0,
    lookY = 0,
    animated = false,
    shadow = true,
    id = 'k',
  } = opts;
  const g = `${id}-cov`;
  const px = lookX;
  const py = lookY;

  const eye = (cx: number, cy: number, side: 'l' | 'r') => {
    if (mood === 'sleepy' || (mood === 'wink' && side === 'r')) {
      return `<path d="M${cx - 15} ${cy + 2} Q${cx} ${cy + 14} ${cx + 15} ${cy + 2}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    }
    if (mood === 'love') {
      return `<path transform="translate(${cx - 16} ${cy - 15}) scale(1.35)" d="M12 21s-8.5-5.3-10.6-10.1C-0.2 6.6 2.6 2 7 2c2.3 0 3.9 1.3 5 3 1.1-1.7 2.7-3 5-3 4.4 0 7.2 4.6 5.6 8.9C20.5 15.7 12 21 12 21z" fill="#FF5B6E"/>`;
    }
    const r = mood === 'wow' ? 23 : 21;
    return `<g class="${animated ? 'k-blink' : ''}" style="transform-origin:${cx}px ${cy}px">
      <ellipse cx="${cx}" cy="${cy}" rx="${r - 1}" ry="${r + 1}" fill="#fff"/>
      <circle cx="${cx + 2 + px}" cy="${cy + 3 + py}" r="${mood === 'wow' ? 10 : 12}" fill="${INK}"/>
      <circle cx="${cx + 6 + px}" cy="${cy - 2 + py}" r="4.2" fill="#fff"/>
      <circle cx="${cx - 2 + px}" cy="${cy + 8 + py}" r="2" fill="#fff" opacity=".8"/>
    </g>`;
  };

  const mouth =
    mood === 'wow'
      ? `<ellipse cx="118" cy="170" rx="8" ry="10" fill="${INK}"/><ellipse cx="118" cy="174" rx="4.5" ry="4" fill="#FF6B6B"/>`
      : mood === 'sleepy'
        ? `<path d="M110 168 Q118 172 126 168" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`
        : `<path d="M104 162 Q118 178 132 162" stroke="${INK}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;

  const rings = [84, 110, 136, 162, 188]
    .map(
      (y) =>
        `<rect x="30" y="${y}" width="22" height="9" rx="4.5" fill="${INK}"/><rect x="34" y="${y + 2.5}" width="8" height="4" rx="2" fill="#fff" opacity=".35"/>`,
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="100%" height="100%" class="k-mascot">
  <defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="${cover[0]}"/>
      <stop offset="1" stop-color="${cover[1]}"/>
    </linearGradient>
    <linearGradient id="${g}-gl" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".55"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  ${shadow ? `<ellipse cx="122" cy="222" rx="74" ry="9" fill="${INK}" opacity=".12"/>` : ''}
  <rect x="66" y="30" width="140" height="168" rx="24" fill="${back}" transform="rotate(9 136 114)"/>
  <rect x="58" y="38" width="140" height="168" rx="22" fill="#FFF6E4" transform="rotate(3.5 128 122)"/>
  <g opacity=".5" transform="rotate(3.5 128 122)">
    <rect x="120" y="58" width="62" height="5" rx="2.5" fill="#E7D9BE"/>
    <rect x="120" y="72" width="48" height="5" rx="2.5" fill="#E7D9BE"/>
  </g>
  <rect x="40" y="56" width="156" height="156" rx="30" fill="url(#${g})"/>
  <rect x="44" y="60" width="148" height="56" rx="26" fill="url(#${g}-gl)"/>
  <path d="M156 50 h22 v52 l-11 -9 l-11 9 z" fill="${ribbon}"/>
  ${rings}
  <path d="M88 108 q8 -7 16 -2" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M134 106 q8 -5 16 2" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${eye(94, 134, 'l')}
  ${eye(142, 134, 'r')}
  <ellipse cx="72" cy="160" rx="10" ry="6.5" fill="#FF6B6B" opacity=".35"/>
  <ellipse cx="164" cy="160" rx="10" ry="6.5" fill="#FF6B6B" opacity=".35"/>
  ${mouth}
</svg>`;
}

/** Launcher-icon artwork: blue squircle background + mascot. */
export function appIconSvg(size = 1024, opts: { withBackground?: boolean; safeScale?: number } = {}): string {
  const { withBackground = true, safeScale = 0.78 } = opts;
  const inner = mascotSvg({ id: 'icon', shadow: false })
    .replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="100%" height="100%" class="k-mascot">', '')
    .replace(/<\/svg>\s*$/, '');
  const s = (size * safeScale) / 240;
  const off = (size - 240 * s) / 2;
  const bg = withBackground
    ? `<defs><linearGradient id="bgk" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#3C7BF2"/><stop offset="1" stop-color="#7FB2FF"/></linearGradient></defs>
       <rect width="${size}" height="${size}" fill="url(#bgk)"/>
       <circle cx="${size * 0.86}" cy="${size * 0.14}" r="${size * 0.2}" fill="#fff" opacity=".10"/>
       <circle cx="${size * 0.1}" cy="${size * 0.95}" r="${size * 0.22}" fill="#fff" opacity=".08"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}<g transform="translate(${off} ${off + size * 0.02}) scale(${s})">${inner}</g></svg>`;
}

export function iconBackgroundSvg(size = 1024): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><linearGradient id="bgk" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#3C7BF2"/><stop offset="1" stop-color="#7FB2FF"/></linearGradient></defs><rect width="${size}" height="${size}" fill="url(#bgk)"/><circle cx="${size * 0.86}" cy="${size * 0.14}" r="${size * 0.2}" fill="#fff" opacity=".10"/></svg>`;
}

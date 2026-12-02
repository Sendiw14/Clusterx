/**
 * A-06 state figures (brief 6.21): small SVGs built only from trace grammar parts used with their true meaning. Every
 * state is complete without its figure (aria-hidden); words carry the meaning.
 */
const svg = (w: number, children: React.ReactNode, label: string) => (
  <svg className="state-fig" data-fig={label} viewBox={`0 0 ${w} 24`} width={w} height={24} aria-hidden="true" focusable="false">{children}</svg>
);
/** 403: a fence, the double bar a refused report stops at. */
export const FenceFigure = () => svg(64, <><line x1="0" y1="12" x2="40" y2="12" className="sf-line" /><rect x="40" y="2" width="8" height="20" className="sf-hatch" /><line x1="44" y1="2" x2="44" y2="22" className="sf-fence" /><line x1="50" y1="2" x2="50" y2="22" className="sf-fence" /></>, "fence");
/** 404: a lane that runs in and stops at an open end. */
export const OpenEndFigure = () => svg(64, <><line x1="0" y1="12" x2="56" y2="12" className="sf-line" /><line x1="56" y1="4" x2="56" y2="20" className="sf-line" /></>, "open-end");
/** Jobs, first use: a record lane with no notches. */
export const EmptyLaneFigure = () => svg(120, <line x1="0" y1="12" x2="120" y2="12" className="sf-lane" />, "empty-lane");

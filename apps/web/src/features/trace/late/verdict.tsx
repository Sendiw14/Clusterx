/** The engine's answer at verdict size; breaks only after underscores. Shared by the server stills and the client chooser. */
export function Verdict({ code, className }: { code: string; className: string }) {
  return (
    <p className={className} data-ok={code === "accepted" || undefined}>
      {code.split("_").map((p, i, a) => <span key={i}>{p}{i < a.length - 1 ? <>_<wbr /></> : null}</span>)}
    </p>
  );
}

export interface LateItem { id: string; label: string; code: string; meaning: string }
export const lateSentence = (it: LateItem) => `${it.code === "accepted" ? "Accepted." : `Refused: ${it.code}.`} ${it.meaning}`;

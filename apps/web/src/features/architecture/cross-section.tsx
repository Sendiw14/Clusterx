import { CONNECTIONS, FLOWS, LAYERS, type Hop } from "./content";
import { FlowChooser } from "./flow-chooser";

/**
 * Asset A-07 / S2 flat: the five layers as HTML, top to bottom, with what crosses each boundary and with which credential.
 * Connectors are drawn per boundary. Workers reach the coordinator by a rail beside PostgreSQL: no path joins the browser
 * (or a worker) to the database. Text stays selectable. Choosing a flow marks its hops (a cut, no motion).
 */
const conn = (from: string, to: string) => CONNECTIONS.find((c) => c.from === from && c.to.startsWith(to))!;
const hopAttr = (hop: Hop) => FLOWS.filter((f) => f.hops.includes(hop)).map((f) => f.id).join(" ");

function Boundary({ hop, from, to, label }: { hop: Hop; from: string; to: string; label: string }) {
  const c = conn(from, to);
  return (
    <li className="xs-b" data-hop={hopAttr(hop)} data-joins={hop}>
      <span className="xs-wire" aria-hidden="true" />
      <p className="xs-b-t"><span className="xs-b-k">{label}</span> {c.proto}; {c.cred}.</p>
      <p className="xs-b-s">{c.status}</p>
    </li>
  );
}

function Layer({ i, id }: { i: number; id: string }) {
  const l = LAYERS[i]!;
  return (
    <li className="xs-l" data-layer={id}>
      <span className="xs-n">{i + 1}</span>
      <h3 className="xs-name">{l.name}</h3>
      <p className="xs-role">{l.text}</p>
      <p className="xs-trust">{l.trust}</p>
      <p className="xs-ev">{l.stat ?? "Implemented, tested"}</p>
    </li>
  );
}

export function CrossSection({ compact = false }: { compact?: boolean } = {}) {
  return (
    <figure id="arch-xs" className="xs" aria-labelledby="arch-xs-t" aria-describedby="arch-desc">
      <figcaption id="arch-xs-t" className="xs-cap">Five layers, top to bottom, and what crosses each boundary</figcaption>
      <p id="arch-desc" className="sr-only">
        From top to bottom: the browser talks to the Next.js server over HTTPS with a session cookie. The Next.js server calls the
        Go control plane REST API with a short-lived signed service assertion. API clients call the same REST API with a scoped API
        token. The control plane is the only component that connects to PostgreSQL. Workers connect to the control plane over
        gRPC with a worker credential, and never to the database.
      </p>
      {/* Wide rows: browser; Next.js beside API clients; the coordinator across both; PostgreSQL beside the workers. */}
      <ol className="xs-grid">
        <Layer i={0} id="browser" />
        <Boundary hop="browser-next" from="Browser" to="Next.js" label="Boundary 1." />
        <Layer i={1} id="next" />
        <Boundary hop="next-rest" from="Next.js server" to="Control plane" label="Boundary 2." />
        <li className="xs-l xs-api" data-layer="api-clients">
          <h3 className="xs-name">API clients</h3>
          <p className="xs-role">curl, scripts. Outside the five layers.</p>
        </li>
        <Boundary hop="client-rest" from="API client" to="Control plane" label="Boundary 2." />
        {/* Workers come before the coordinator in reading order: on phones the stack then runs down into the
            coordinator and ends at PostgreSQL, and no worker wire ever sits next to the database. */}
        <Layer i={4} id="workers" />
        <Boundary hop="worker-grpc" from="Worker" to="Control plane" label="Boundary 3." />
        <Layer i={2} id="coordinator" />
        <Boundary hop="coord-db" from="Control plane" to="PostgreSQL" label="To the database." />
        <Layer i={3} id="postgres" />
      </ol>
      {!compact && <FlowChooser />}
      {!compact && <dl className="xs-flows">
        {FLOWS.map((f) => (
          <div key={f.id} data-flow-text={f.id}>
            <dt>{f.label}</dt>
            <dd><ol>{f.words.map((w) => <li key={w}>{w}</li>)}</ol></dd>
          </div>
        ))}
      </dl>}
    </figure>
  );
}

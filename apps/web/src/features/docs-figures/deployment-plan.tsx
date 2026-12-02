/**
 * A-10 "topology plan" (deployment plate): hosts and connections, with verified and not-yet-verified material in two
 * zones that differ in shape, fill and label, never by dashes (dashes mean unfenced work). Facts from the deployment page.
 */
export function DeploymentPlan() {
  return (
    <figure className="plan" aria-labelledby="plan-cap">
      <div className="plan-zone" data-zone="verified">
        <p className="plan-zl">Verified locally</p>
        <div className="plan-host">
          <p className="plan-h">Local Compose stack <span>development only; run 2026-11-18, audited 2026-11-20</span></p>
          <ul>
            <li><b>control-plane</b> REST 8080, metrics 9091, on loopback</li>
            <li><b>worker</b>, <b>worker-2</b>, <b>worker-3</b> to the control plane over gRPC, one credential each</li>
            <li><b>postgres</b> 18.7 on loopback 5432, reached only by the control plane</li>
            <li><b>migrate</b> and the optional <b>retention</b> run once and exit</li>
          </ul>
        </div>
        <div className="plan-host">
          <p className="plan-h">Production example, one Linux VM <span>started on a developer machine, 2026-11-20</span></p>
          <ul>
            <li><b>Caddy</b> terminates TLS and is the only service with published ports</li>
            <li><b>web server</b> to the control plane over TLS</li>
            <li><b>three workers</b> to the control plane over gRPC with TLS</li>
            <li><b>PostgreSQL</b> on an internal network, not reachable from the web container</li>
          </ul>
        </div>
      </div>
      <div className="plan-zone" data-zone="unverified">
        <p className="plan-zl">Not yet verified</p>
        <ul>
          <li>A real host, an amd64 machine</li>
          <li>Public DNS and ACME certificates, a firewall</li>
          <li>Workers on a separate host</li>
          <li>A rolling restart</li>
          <li>Real GitHub sign-in</li>
          <li>Alert routing: no Alertmanager is shipped</li>
        </ul>
      </div>
      <figcaption id="plan-cap">Where each part runs, and what has been run. Left: verified on local machines only. Right: written down, never run.</figcaption>
    </figure>
  );
}

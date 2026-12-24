import { useState } from "react";
import AgentRelay from "./reactbits/AgentRelay";

export type Stage = { id: string; name: string; task: string; text: string; source: string; output: string };

const icons = {
  sort: <path d="M4 6h16M7 12h10M10 18h4" />,
  brief: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />,
  review: <path d="M4 12.500 9.500 18 20 6.500" />,
  measure: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
};

export default function AgentFlow({ stages, task, label }: { stages: Stage[]; task: string; label: string }) {
  const [chosen, choose] = useState(stages[0].id);
  return (
    <div className="agent-flow">
      <AgentRelay
        agents={stages.map(({ id, name, task }) => ({ id, name, task, color: "var(--accent)",
          icon: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[id as keyof typeof icons]}</svg> }))}
        value={chosen} onChange={choose} label={task} ariaLabel={label} width="100%" spacing={10} duration={820}
      />
      <div aria-live="polite">
        {stages.map(stage => (
          <div className="agent-panel" key={stage.id} hidden={stage.id !== chosen}>
            <p>{stage.text}</p>
            <figure>
              <figcaption>{stage.source}</figcaption>
              <pre tabIndex={0}>{stage.output}</pre>
            </figure>
          </div>
        ))}
      </div>
    </div>
  );
}

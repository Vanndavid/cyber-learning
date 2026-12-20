"use client";

import { Terminal } from "./Terminal";
import { basicsScenario, encodingScenario, forensicsScenario, grepScenario } from "./scenarios";
import type { Scenario } from "./shell";
import { FlagForm, LabFrame, useLab } from "../LabFrame";

const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "");

function TerminalLab({ id, make, flag }: { id: string; make: () => Scenario; flag: string }) {
  const { solved, complete } = useLab(id);
  const check = (value: string) => {
    const ok = normalize(value) === normalize(flag);
    if (ok) complete(1);
    return ok;
  };
  return (
    <LabFrame id={id}>
      <Terminal makeScenario={make} onFlag={check} solved={solved[0]} />
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-400">
          Type <code className="text-ink-100">help</code> for commands and <code className="text-ink-100">hint</code> if you&apos;re stuck. Submit
          in the terminal with <code className="text-ink-100">submit FLAG{"{...}"}</code> or use the form.
        </p>
      </div>
      <div className="mt-3">
        <FlagForm onSubmit={check} />
      </div>
    </LabFrame>
  );
}

// Flags are compared client-side: this is a learning sandbox, not a competition.
export const TermBasics = () => <TerminalLab id="term-basics" make={basicsScenario} flag="FLAG{d0tfiles_are_not_hidd3n}" />;
export const TermGrep = () => <TerminalLab id="term-grep" make={grepScenario} flag="FLAG{gr3p_and_pip3s_ftw}" />;
export const TermEncoding = () => <TerminalLab id="term-encoding" make={encodingScenario} flag="FLAG{enc0ding_is_n0t_encrypti0n}" />;
export const TermForensics = () => <TerminalLab id="term-forensics" make={forensicsScenario} flag="FLAG{203.0.113.77_backup}" />;

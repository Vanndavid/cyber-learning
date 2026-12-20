"use client";

import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";

const extensions = [javascript()];

export function Editor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme="dark"
      minHeight="220px"
      maxHeight="480px"
      basicSetup={{ foldGutter: false, highlightActiveLineGutter: true }}
    />
  );
}

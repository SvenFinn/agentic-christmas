"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/types";
import { Button } from "./ui";

const EXAMPLES = ["Räum meine Downloads auf", "Warum dieser Ordner für scan_0093.pdf?", "Mach das rückgängig"];

const STYLES: Record<ChatMessage["role"], string> = {
  user: "ml-8 bg-accent text-accent-ink",
  assistant: "mr-8 bg-muted",
  app: "border border-line text-soft",
};

export function Chat({ messages, busy, thinking, send }: { messages: ChatMessage[]; busy: boolean; thinking: boolean; send: (text: string) => void }) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length > 0) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, thinking]);

  const submit = (value: string) => {
    if (busy || !value.trim()) return;
    send(value.trim());
    setText("");
  };

  return (
    <section aria-label="Chat" className="flex h-full min-h-0 flex-col">
      <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Chat</h2>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 text-sm" aria-live="polite">
        {messages.length === 0 && (
          <p className="text-soft">Frag nach Gründen, ändere Ziele oder nimm etwas zurück. Verschoben wird erst, wenn du bestätigst.</p>
        )}
        {messages.map((m, i) => (
          <p key={i} className={`whitespace-pre-wrap break-words rounded-lg px-3 py-2 ${STYLES[m.role]}`}>
            {m.text}
          </p>
        ))}
        {thinking && <p className="text-soft">Der Agent überlegt …</p>}
        <div ref={end} />
      </div>
      <div className="border-t border-line p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" disabled={busy} onClick={() => submit(example)} className="rounded-full border border-line px-2.5 py-1 text-left text-xs hover:bg-muted disabled:opacity-45">
              {example}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit(text);
          }}
        >
          <input className="field min-w-0 flex-1" aria-label="Nachricht" placeholder="Nachricht an den Agenten" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" variant="primary" disabled={busy || !text.trim()}>
            Senden
          </Button>
        </form>
      </div>
    </section>
  );
}

"use client";

import { useRef, useState, useTransition } from "react";
import { Bot, Send, Sparkles, UserRound } from "lucide-react";
import { askAssistantAction, type AssistantResult } from "@/app/(app)/assistant/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ChatEntry {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
}

const SUGGESTIONS = [
  "Show today's sales.",
  "Which products are running low?",
  "Show pending orders.",
  "Summarise this week's business.",
  "How much money is pending from customers?",
];

export function AssistantChat({ configured }: { configured: boolean }) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLUListElement>(null);

  function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;

    setEntries((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", text: trimmed },
    ]);
    setQuestion("");

    startTransition(async () => {
      const result: AssistantResult = await askAssistantAction(trimmed);
      setEntries((current) => [
        ...current,
        result.ok
          ? { id: crypto.randomUUID(), role: "assistant", text: result.answer }
          : { id: crypto.randomUUID(), role: "error", text: result.message },
      ]);
      requestAnimationFrame(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      });
    });
  }

  return (
    <div className="flex h-[calc(100dvh-16rem)] min-h-96 flex-col rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70">
      <div className="flex items-center gap-2 border-b border-ink-600 px-4 py-3">
        <span className="flex size-7 items-center justify-center rounded-lg bg-electric-500/10 text-electric-300">
          <Sparkles className="size-3.5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-medium text-mist-100">KAVERIA Assistant</p>
          <p className="text-[11px] text-mist-500">English · हिन्दी · বাংলা · read-only</p>
        </div>
      </div>

      <ul ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {entries.length === 0 ? (
          <li className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <Bot className="size-8 text-mist-500" aria-hidden="true" />
            <p className="max-w-sm text-sm text-mist-400">
              Ask about your sales, stock, orders or dues. Answers use only your business data -
              the assistant never invents numbers and cannot change anything.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={!configured || pending}
                  onClick={() => ask(suggestion)}
                  className="rounded-full border border-ink-500 px-3 py-1.5 text-xs text-mist-300 transition-colors hover:border-electric-500/40 hover:text-mist-100 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </li>
        ) : (
          entries.map((entry) => (
            <li
              key={entry.id}
              className={cn("flex gap-2.5", entry.role === "user" ? "justify-end" : "justify-start")}
            >
              {entry.role !== "user" ? (
                <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-md bg-electric-500/10 text-electric-300">
                  <Bot className="size-3.5" aria-hidden="true" />
                </span>
              ) : null}
              <div
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-sm",
                  entry.role === "user"
                    ? "bg-electric-500 text-white"
                    : entry.role === "error"
                      ? "border border-danger-500/30 bg-danger-500/10 text-danger-400"
                      : "border border-ink-600 bg-ink-900 text-mist-200",
                )}
              >
                {entry.text}
              </div>
              {entry.role === "user" ? (
                <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-md bg-ink-700 text-mist-300">
                  <UserRound className="size-3.5" aria-hidden="true" />
                </span>
              ) : null}
            </li>
          ))
        )}
        {pending ? (
          <li className="flex items-center gap-2 text-xs text-mist-500">
            <span className="size-1.5 animate-pulse rounded-full bg-electric-400" />
            Thinking with your business data...
          </li>
        ) : null}
      </ul>

      <div className="border-t border-ink-600 p-3">
        {!configured ? (
          <Alert tone="warning" className="mb-3">
            The AI provider is not configured on this deployment. Ask the owner to add
            AI_API_KEY and AI_MODEL to the server environment.
          </Alert>
        ) : null}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
          className="flex items-center gap-2"
        >
          <Input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask in English, Hindi or Bengali..."
            aria-label="Ask the assistant"
            disabled={!configured || pending}
            maxLength={1000}
          />
          <Button type="submit" size="icon" disabled={!configured || pending || !question.trim()} aria-label="Send question">
            <Send className="size-4" aria-hidden="true" />
          </Button>
        </form>
      </div>
    </div>
  );
}

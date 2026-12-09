"use client";

import * as React from "react";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  User,
} from "lucide-react";
import type { MentorConversation, MentorMessage } from "@/types/database";
import { formatRelativeDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { toast } from "sonner";

const STARTER_PROMPTS = [
  "Based on my target role, what 3 skills should I prioritize this month?",
  "How should I structure my project bullets on my resume for backend roles?",
  "Give me a realistic 2-week revision strategy before campus technical interviews.",
  "How do I explain a small academic or project gap in an HR interview?",
];

export function MentorClient({
  initialConversations,
  initialMessages,
}: {
  initialConversations: MentorConversation[];
  initialMessages: MentorMessage[];
}) {
  const [conversations, setConversations] =
    React.useState<MentorConversation[]>(initialConversations);
  const [messages, setMessages] = React.useState<MentorMessage[]>(initialMessages);
  const [activeConvId, setActiveConvId] = React.useState<string | null>(
    initialConversations[0]?.id ?? null
  );
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [lastError, setLastError] = React.useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = React.useState<string | null>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  const activeMessages = React.useMemo(
    () =>
      activeConvId
        ? messages.filter((m) => m.conversation_id === activeConvId)
        : [],
    [messages, activeConvId]
  );

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, sending]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setLastError(null);
    setFailedPrompt(null);
    setSending(true);
    setInput("");

    try {
      const res = await fetch("/api/mentor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: activeConvId ?? undefined,
          message: trimmed,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLastError(json.error || "Unable to reach AI Career Mentor.");
        setFailedPrompt(trimmed);
        toast.error(json.error || "Mentor request failed.");
        return;
      }

      const convId = json.conversation_id as string;
      if (!activeConvId) {
        setActiveConvId(convId);
        setConversations((prev) => [
          {
            id: convId,
            user_id: "",
            title: trimmed.slice(0, 60),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }

      const added: MentorMessage[] = [];
      if (json.user_message) added.push(json.user_message);
      if (json.assistant_message) added.push(json.assistant_message);
      setMessages((prev) => [...prev, ...added]);
    } catch {
      setLastError("Network error communicating with AI Mentor.");
      setFailedPrompt(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">AI Career Mentor</h1>
          <p className="mt-1 text-xs text-ink-muted">
            Conversational guidance grounded in your profile, resume feedback, and placement activity.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setActiveConvId(null);
            setLastError(null);
          }}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          New Conversation
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Conversation History */}
        <Card className="lg:col-span-3 h-fit">
          <CardHeader>
            <CardTitle>Conversations ({conversations.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-2 max-h-[520px] overflow-y-auto space-y-1">
            {conversations.length === 0 ? (
              <p className="p-3 text-xs text-ink-muted">
                Start a conversation on the right to save mentor threads.
              </p>
            ) : (
              conversations.map((conv) => {
                const active = conv.id === activeConvId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(conv.id);
                      setLastError(null);
                    }}
                    className={`w-full rounded-md px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-accent-soft text-ink"
                        : "hover:bg-surface-subtle text-ink-secondary"
                    }`}
                  >
                    <p className="truncate text-xs font-medium">{conv.title}</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {formatRelativeDate(conv.updated_at)}
                    </p>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Chat Area */}
        <Card className="lg:col-span-9 flex flex-col min-h-[560px]">
          <CardContent className="flex flex-1 flex-col justify-between p-5 gap-4">
            <div className="flex-1 space-y-4 overflow-y-auto max-h-[440px] pr-1">
              {activeMessages.length === 0 ? (
                <div className="py-8 space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-ink">
                      Ask about roadmaps, interviews, or skill gaps
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Try one of these prompts or ask a specific question about your preparation:
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-md border border-line bg-canvas p-3 text-left text-xs text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeMessages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      {!isUser && (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface-subtle text-accent">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}
                      <div
                        className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed space-y-2 ${
                          isUser
                            ? "bg-accent text-white"
                            : "border border-line bg-canvas text-ink"
                        }`}
                      >
                        <div className="whitespace-pre-wrap">{msg.content}</div>

                        {!isUser &&
                          msg.structured_data?.action_items &&
                          msg.structured_data.action_items.length > 0 && (
                            <div className="border-t border-line pt-2 space-y-1">
                              <p className="font-medium text-ink text-[11px]">
                                Suggested Next Steps
                              </p>
                              <ul className="space-y-1 text-ink-secondary">
                                {msg.structured_data.action_items.map((item, i) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                        {!isUser &&
                          msg.structured_data?.follow_up_prompts &&
                          msg.structured_data.follow_up_prompts.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {msg.structured_data.follow_up_prompts.map((fp) => (
                                <button
                                  key={fp}
                                  type="button"
                                  onClick={() => sendMessage(fp)}
                                  className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] text-ink-secondary hover:bg-surface-subtle hover:text-ink cursor-pointer"
                                >
                                  {fp}
                                </button>
                              ))}
                            </div>
                          )}
                      </div>
                      {isUser && (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface-subtle text-ink-secondary">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {sending && (
                <div className="flex items-center gap-3 text-xs text-ink-muted">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-surface-subtle text-accent">
                    <Bot className="h-4 w-4 animate-pulse" />
                  </div>
                  <span>Analyzing your profile and preparing guidance...</span>
                </div>
              )}

              {lastError && (
                <div className="flex items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft p-3 text-xs text-danger">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{lastError}</span>
                  </div>
                  {failedPrompt && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => sendMessage(failedPrompt)}
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </Button>
                  )}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-line pt-3">
              <Textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                placeholder="Ask your career mentor anything about placements, projects, or interviews..."
                className="min-h-[44px] resize-none"
              />
              <Button type="submit" disabled={sending || !input.trim()}>
                <Send className="h-4 w-4" />
                <span className="sr-only">Send message</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

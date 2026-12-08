'use client';

import * as React from 'react';
import { MessageSquare, Plus, RefreshCw, Send, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { AIShell } from '@/features/ai/ai-shell';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import type { Business } from '@/types/api';

const SUGGESTED_QUESTIONS = [
  'How is my business performing overall?',
  'Which campaigns are generating the most revenue?',
  'Which marketing channel has the best ROAS?',
  'Which funnel stage has the highest drop-off?',
  'Summarize my latest A/B experiment results.',
];

interface ChatMsg {
  id: string;
  role: string;
  content: string;
  citationsJson?: {
    reportingPeriod?: { startDate: string; endDate: string };
    observedFacts?: string[];
    interpretations?: string[];
    supportingMetrics?: Array<{ label: string; value: string }>;
    limitations?: string[];
  } | null;
}

interface ConvSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export default function AIChatPage() {
  const { activeWorkspace } = useWorkspace();
  const { showToast } = useToast();

  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [businessId, setBusinessId] = React.useState('');
  const [preset, setPreset] = React.useState('last_30_days');

  const [conversations, setConversations] = React.useState<ConvSummary[]>([]);
  const [activeConvId, setActiveConvId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<ChatMsg[]>([]);
  const [input, setInput] = React.useState('');
  const [lastFailedInput, setLastFailedInput] = React.useState<string | null>(null);
  const [chatError, setChatError] = React.useState<string | null>(null);
  const [isSending, setIsSending] = React.useState(false);

  const loadConversations = React.useCallback(async () => {
    if (!activeWorkspace) return;
    const res = await fetch(
      `/api/ai/conversations?workspaceId=${activeWorkspace.id}`,
      { credentials: 'include' },
    );
    if (res.ok) {
      const json = await res.json();
      setConversations(json.conversations || []);
    }
  }, [activeWorkspace]);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    api.businesses.list(activeWorkspace.id).then((r) => setBusinesses(r.businesses));
    void loadConversations();
  }, [activeWorkspace, loadConversations]);

  const selectConversation = async (id: string) => {
    setActiveConvId(id);
    setChatError(null);
    const res = await fetch(`/api/ai/conversations/${id}`, {
      credentials: 'include',
    });
    if (res.ok) {
      const json = await res.json();
      setMessages(json.conversation.messages || []);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    const res = await fetch(`/api/ai/conversations/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
      showToast('Conversation deleted');
      await loadConversations();
    }
  };

  const sendMessage = async (textToSend: string) => {
    if (!activeWorkspace || !textToSend.trim()) return;
    setChatError(null);
    setLastFailedInput(null);
    setIsSending(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          conversationId: activeConvId,
          businessId: businessId || null,
          preset,
          message: textToSend.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLastFailedInput(textToSend.trim());
        throw new Error(json?.error?.message || 'Unable to get AI response');
      }
      setActiveConvId(json.conversationId);
      setMessages((prev) => [...prev, json.userMsg, json.assistantMsg]);
      setInput('');
      await loadConversations();
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Chat request failed');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AIShell
      title="Natural Language Marketing Chat"
      description="Ask questions grounded strictly in your workspace's verified analytics and experiments"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Conversation History Sidebar */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Conversations</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveConvId(null);
                  setMessages([]);
                  setChatError(null);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {conversations.length === 0 ? (
              <p className="text-xs text-muted-foreground">No saved conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-md border p-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => selectConversation(c.id)}
                    className="flex-1 truncate text-left font-medium hover:text-primary"
                  >
                    <MessageSquare className="mr-1.5 inline h-3.5 w-3.5" />
                    {c.title}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${c.title}`}
                    onClick={() => handleDeleteConversation(c.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Main Chat Area */}
        <Card className="lg:col-span-8">
          <CardHeader className="border-b pb-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <Select
                aria-label="Chat business scope"
                value={businessId}
                onChange={(e) => setBusinessId(e.target.value)}
              >
                <option value="">All Workspace Businesses</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Chat reporting period"
                value={preset}
                onChange={(e) => setPreset(e.target.value)}
              >
                <option value="last_7_days">Last 7 Days</option>
                <option value="last_30_days">Last 30 Days</option>
                <option value="last_90_days">Last 90 Days</option>
                <option value="this_month">This Month</option>
                <option value="this_year">This Year</option>
              </Select>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-4">
            {/* Suggested Questions */}
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setInput(q)}
                  className="rounded-full border bg-muted/40 px-2.5 py-1 text-xs hover:bg-accent"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-md border bg-background p-4">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Ask a question about your campaigns, channels, funnel, profitability, or
                  experiments.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={
                      m.role === 'user'
                        ? 'ml-auto max-w-[85%] rounded-lg bg-primary p-3 text-sm text-primary-foreground'
                        : 'mr-auto max-w-[92%] rounded-lg border bg-card p-3 text-sm space-y-2'
                    }
                  >
                    <p>{m.content}</p>
                    {m.role === 'assistant' && m.citationsJson && (
                      <div className="space-y-1.5 border-t pt-2 text-xs text-muted-foreground">
                        {m.citationsJson.reportingPeriod && (
                          <div>
                            <Badge variant="outline">
                              Period: {m.citationsJson.reportingPeriod.startDate} to{' '}
                              {m.citationsJson.reportingPeriod.endDate}
                            </Badge>
                          </div>
                        )}
                        {m.citationsJson.supportingMetrics &&
                          m.citationsJson.supportingMetrics.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {m.citationsJson.supportingMetrics.map((sm, idx) => (
                                <Badge key={idx} variant="secondary">
                                  {sm.label}: {sm.value}
                                </Badge>
                              ))}
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {chatError && (
              <Alert variant="error">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{chatError}</span>
                  {lastFailedInput && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => sendMessage(lastFailedInput)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </Button>
                  )}
                </div>
              </Alert>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex gap-2"
            >
              <Input
                aria-label="Ask AI Marketing Analyst"
                placeholder="Ask about campaign ROAS, CAC trends, funnel drop-off..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <Button type="submit" isLoading={isSending} disabled={!input.trim()}>
                <Send className="h-4 w-4" />
                Send
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AIShell>
  );
}

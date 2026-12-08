'use client';

import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { PageLoading } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { AIShell } from '@/features/ai/ai-shell';
import { useWorkspace } from '@/features/workspaces/workspace-context';

interface RecommendationItem {
  id: string;
  category: string;
  title: string;
  description: string;
  supportingEvidence: string;
  expectedImpactDirection: string;
  confidenceLevel: string;
  requiredAction: string;
  potentialRisk: string;
  status: 'NEW' | 'REVIEWED' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'DISMISSED';
  reportingPeriod: string;
}

export default function AIRecommendationsPage() {
  const { activeWorkspace } = useWorkspace();
  const { showToast } = useToast();
  const [recommendations, setRecommendations] = React.useState<RecommendationItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [genError, setGenError] = React.useState<string | null>(null);

  const loadRecommendations = React.useCallback(async () => {
    if (!activeWorkspace) return;
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/ai/recommendations?workspaceId=${activeWorkspace.id}`,
        { credentials: 'include' },
      );
      if (res.ok) {
        const json = await res.json();
        setRecommendations(json.recommendations || []);
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace]);

  React.useEffect(() => {
    void loadRecommendations();
  }, [loadRecommendations]);

  const handleGenerate = async () => {
    if (!activeWorkspace) return;
    setGenError(null);
    setIsGenerating(true);
    try {
      const res = await fetch('/api/ai/recommendations/generate', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          preset: 'last_30_days',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || 'Generation failed');
      showToast('Advisory recommendations generated');
      await loadRecommendations();
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReview = async (id: string, status: string) => {
    const res = await fetch(`/api/ai/recommendations/${id}/review`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Recommendation marked ${status}`);
      await loadRecommendations();
    }
  };

  return (
    <AIShell
      title="Advisory Marketing Recommendations"
      description="Review, accept, or dismiss AI-generated recommendations. Accepting never alters live budgets automatically."
    >
      <div className="flex justify-end">
        <Button onClick={handleGenerate} isLoading={isGenerating} disabled={!activeWorkspace}>
          <Sparkles className="h-4 w-4" />
          Generate Recommendations
        </Button>
      </div>

      {genError && <Alert variant="error">{genError}</Alert>}

      {isLoading ? (
        <PageLoading label="Loading recommendations..." />
      ) : recommendations.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No recommendations yet"
          description="Generate advisory recommendations when AI is configured, or review existing ones here."
        />
      ) : (
        <div className="space-y-4">
          {recommendations.map((rec) => (
            <Card key={rec.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{rec.category}</Badge>
                      <Badge variant="secondary">{rec.confidenceLevel} Confidence</Badge>
                      <Badge>{rec.status}</Badge>
                    </div>
                    <CardTitle className="mt-2 text-base">{rec.title}</CardTitle>
                    <CardDescription>{rec.description}</CardDescription>
                  </div>

                  <Select
                    aria-label={`Review ${rec.title}`}
                    value={rec.status}
                    onChange={(e) => handleReview(rec.id, e.target.value)}
                    className="w-40"
                  >
                    <option value="NEW">New</option>
                    <option value="REVIEWED">Reviewed</option>
                    <option value="ACCEPTED">Accepted</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="DISMISSED">Dismissed</option>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs text-muted-foreground">
                <div>
                  <strong className="text-foreground">Supporting Evidence:</strong>{' '}
                  {rec.supportingEvidence}
                </div>
                <div>
                  <strong className="text-foreground">Required Action:</strong>{' '}
                  {rec.requiredAction}
                </div>
                <div>
                  <strong className="text-foreground">Potential Risk:</strong>{' '}
                  {rec.potentialRisk}
                </div>
                <div>Reporting Period: {rec.reportingPeriod}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AIShell>
  );
}

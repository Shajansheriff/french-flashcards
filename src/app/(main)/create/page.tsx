"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Flashcard } from "@/components/flashcard";

interface CreatedCard {
  id: string;
  frenchWord: string;
  article: string | null;
  englishMeaning: string;
  ipa: string;
  contextSentenceFr: string;
  contextSentenceEn: string;
  audioNormalUrl: string;
  audioSlowUrl: string;
}

export default function CreatePage() {
  const router = useRouter();
  const [word, setWord] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCard, setCreatedCard] = useState<CreatedCard | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim()) return;

    setLoading(true);
    setError(null);
    setCreatedCard(null);

    try {
      const response = await fetch("/api/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: word.trim(), isPublic }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to create card");
      }

      const card = await response.json();
      setCreatedCard(card);
      setWord("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-4xl py-8 space-y-8">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Sparkles className="h-8 w-8 text-primary" />
          Create Card
        </h1>
        <p className="text-muted-foreground">
          Enter a French word and AI will generate a complete flashcard with pronunciation
        </p>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>New Flashcard</CardTitle>
          <CardDescription>
            The AI will generate the article, meaning, IPA pronunciation, context sentence, and audio
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="word">French Word</Label>
              <Input
                id="word"
                placeholder="e.g., pomme, manger, belle"
                value={word}
                onChange={(e) => setWord(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isPublic"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="h-4 w-4 rounded border-input"
              />
              <Label htmlFor="isPublic" className="text-sm font-normal">
                Add to public library (others can use this card)
              </Label>
            </div>

            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-500/10 rounded-md">
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading || !word.trim()}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Card
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Preview */}
      {createdCard && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Card Created!</h2>
          <div className="h-[400px]">
            <Flashcard
              frenchWord={createdCard.frenchWord}
              article={createdCard.article}
              englishMeaning={createdCard.englishMeaning}
              ipa={createdCard.ipa}
              contextSentenceFr={createdCard.contextSentenceFr}
              contextSentenceEn={createdCard.contextSentenceEn}
              audioNormalUrl={createdCard.audioNormalUrl}
              audioSlowUrl={createdCard.audioSlowUrl}
              showStatus={false}
              className="h-full"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setCreatedCard(null)}>
              Create Another
            </Button>
            <Button variant="outline" onClick={() => router.push("/library")}>
              Go to Library
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}


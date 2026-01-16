"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const ICON_OPTIONS = ["👋", "🍎", "✈️", "🔢", "👨‍👩‍👧", "🏠", "💼", "🎉", "📚", "🌟"];
const COLOR_OPTIONS = [
  "#ef4444", "#f97316", "#f59e0b", "#84cc16", "#22c55e",
  "#14b8a6", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6",
];

export default function GenerateCollectionPage() {
  const router = useRouter();
  const [theme, setTheme] = useState("");
  const [description, setDescription] = useState("");
  const [cardCount, setCardCount] = useState(15);
  const [icon, setIcon] = useState("📚");
  const [color, setColor] = useState("#6366f1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!theme.trim()) return;

    setLoading(true);
    setError(null);
    setProgress("Generating card data with AI...");

    try {
      const response = await fetch("/api/admin/generate-collection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme: theme.trim(),
          description: description.trim() || undefined,
          cardCount,
          icon,
          color,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to generate collection");
      }

      const result = await response.json();
      setProgress(`Created collection with ${result.cardsCreated} cards!`);

      setTimeout(() => {
        router.push(`/collections/featured/${result.collection.id}`);
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-2xl py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-primary" />
            Generate Collection
          </h1>
          <p className="text-muted-foreground">
            AI will create flashcards with audio for your theme
          </p>
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Collection Details</CardTitle>
          <CardDescription>
            Enter a theme and the AI will generate French vocabulary with pronunciations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="theme">Theme *</Label>
              <Input
                id="theme"
                placeholder="e.g., Food & Dining, Travel Essentials, Greetings"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe what vocabulary this collection should include"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={loading}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label>Number of Cards: {cardCount}</Label>
              <Slider
                value={[cardCount]}
                onValueChange={(v) => setCardCount(v[0])}
                min={5}
                max={30}
                step={1}
                disabled={loading}
              />
              <p className="text-sm text-muted-foreground">
                More cards = longer generation time (~3 sec per card)
              </p>
            </div>

            <div className="space-y-2">
              <Label>Icon</Label>
              <div className="flex flex-wrap gap-2">
                {ICON_OPTIONS.map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setIcon(i)}
                    disabled={loading}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg text-xl transition-colors ${
                      icon === i
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted hover:bg-accent"
                    }`}
                  >
                    {i}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    disabled={loading}
                    className={`h-8 w-8 rounded-full transition-transform ${
                      color === c ? "ring-2 ring-offset-2 ring-primary scale-110" : ""
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">Preview:</p>
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-xl"
                  style={{ backgroundColor: color + "20" }}
                >
                  {icon}
                </span>
                <div>
                  <p className="font-medium">{theme || "Collection Name"}</p>
                  <p className="text-sm text-muted-foreground">
                    {cardCount} cards
                  </p>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-500/10 rounded-md">
                {error}
              </div>
            )}

            {progress && loading && (
              <div className="p-3 text-sm text-primary bg-primary/10 rounded-md">
                {progress}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || !theme.trim()}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating... (this may take a minute)
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Collection
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}


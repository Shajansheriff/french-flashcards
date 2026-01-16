"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { BookOpen, Check, X, ArrowRight, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Flashcard } from "@/components/flashcard";
import { Skeleton } from "@/components/ui/skeleton";

interface StudyCard {
  id: string;
  frenchWord: string;
  article: string | null;
  englishMeaning: string;
  ipa: string;
  contextSentenceFr: string;
  contextSentenceEn: string;
  audioNormalUrl: string;
  audioSlowUrl: string;
  userProgress: {
    status: string;
    reviewCount: number;
  };
}

interface SessionStats {
  total: number;
  reviewed: number;
  correct: number;
}

export default function StudyPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const collectionId = searchParams.get("collection");

  const [cards, setCards] = useState<StudyCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SessionStats>({ total: 0, reviewed: 0, correct: 0 });
  const [sessionComplete, setSessionComplete] = useState(false);
  const [startTime, setStartTime] = useState<number>(Date.now());

  useEffect(() => {
    async function fetchCards() {
      try {
        const url = collectionId
          ? `/api/cards?collection=${collectionId}`
          : "/api/cards?scope=all";
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          // Shuffle cards
          const shuffled = [...data].sort(() => Math.random() - 0.5);
          setCards(shuffled);
          setStats({ total: shuffled.length, reviewed: 0, correct: 0 });
        }
      } catch (error) {
        console.error("Error fetching cards:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchCards();
  }, [collectionId]);

  const currentCard = cards[currentIndex];

  const handleReview = async (result: "knew_it" | "didnt_know") => {
    if (!currentCard) return;

    const timeSpentMs = Date.now() - startTime;

    // Log the review
    try {
      await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: currentCard.id,
          result,
          timeSpentMs,
        }),
      });
    } catch (error) {
      console.error("Error logging review:", error);
    }

    // Update stats
    setStats((prev) => ({
      ...prev,
      reviewed: prev.reviewed + 1,
      correct: result === "knew_it" ? prev.correct + 1 : prev.correct,
    }));

    // Move to next card
    if (currentIndex < cards.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsFlipped(false);
      setStartTime(Date.now());
    } else {
      setSessionComplete(true);
    }
  };

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (sessionComplete) return;

      switch (e.key) {
        case " ":
        case "Enter":
          if (!isFlipped) {
            setIsFlipped(true);
          }
          break;
        case "ArrowRight":
        case "1":
          if (isFlipped) {
            handleReview("knew_it");
          }
          break;
        case "ArrowLeft":
        case "2":
          if (isFlipped) {
            handleReview("didnt_know");
          }
          break;
      }
    },
    [isFlipped, sessionComplete, currentIndex]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (loading) {
    return (
      <div className="container max-w-2xl py-8">
        <Skeleton className="h-12 w-48 mb-6" />
        <Skeleton className="h-[400px] rounded-2xl" />
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="container max-w-2xl py-8">
        <Card className="p-8 text-center">
          <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">No cards to study</h2>
          <p className="text-muted-foreground mb-4">
            Add some cards to your library first
          </p>
          <Button onClick={() => router.push("/discover")}>
            Browse Cards
          </Button>
        </Card>
      </div>
    );
  }

  if (sessionComplete) {
    const percentage = Math.round((stats.correct / stats.total) * 100);

    return (
      <div className="container max-w-2xl py-8">
        <Card className="p-8 text-center">
          <Trophy className="h-16 w-16 mx-auto text-primary mb-4" />
          <h2 className="text-2xl font-bold mb-2">Session Complete!</h2>
          <p className="text-muted-foreground mb-6">
            Great job studying your French vocabulary
          </p>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold">{stats.total}</p>
              <p className="text-sm text-muted-foreground">Cards Reviewed</p>
            </div>
            <div className="p-4 bg-emerald-500/10 rounded-lg">
              <p className="text-3xl font-bold text-emerald-500">{stats.correct}</p>
              <p className="text-sm text-muted-foreground">Correct</p>
            </div>
            <div className="p-4 bg-primary/10 rounded-lg">
              <p className="text-3xl font-bold text-primary">{percentage}%</p>
              <p className="text-sm text-muted-foreground">Accuracy</p>
            </div>
          </div>

          <div className="flex gap-2 justify-center">
            <Button onClick={() => router.push("/library")}>
              Back to Library
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setCurrentIndex(0);
                setIsFlipped(false);
                setSessionComplete(false);
                setStats({ total: cards.length, reviewed: 0, correct: 0 });
                setStartTime(Date.now());
              }}
            >
              Study Again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-2xl py-8 space-y-6">
      {/* Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium">
            {currentIndex + 1} / {cards.length}
          </span>
        </div>
        <Progress value={((currentIndex + 1) / cards.length) * 100} />
      </div>

      {/* Card */}
      <div className="h-[400px]">
        <Flashcard
          frenchWord={currentCard.frenchWord}
          article={currentCard.article}
          englishMeaning={currentCard.englishMeaning}
          ipa={currentCard.ipa}
          contextSentenceFr={currentCard.contextSentenceFr}
          contextSentenceEn={currentCard.contextSentenceEn}
          audioNormalUrl={currentCard.audioNormalUrl}
          audioSlowUrl={currentCard.audioSlowUrl}
          status={currentCard.userProgress.status as "new" | "learning" | "learned"}
          className="h-full"
          onFlip={setIsFlipped}
        />
      </div>

      {/* Actions */}
      {isFlipped && (
        <div className="flex justify-center gap-4">
          <Button
            variant="outline"
            size="lg"
            className="w-40 border-red-500/50 text-red-500 hover:bg-red-500/10"
            onClick={() => handleReview("didnt_know")}
          >
            <X className="mr-2 h-5 w-5" />
            Didn&apos;t Know
          </Button>
          <Button
            size="lg"
            className="w-40 bg-emerald-500 hover:bg-emerald-600"
            onClick={() => handleReview("knew_it")}
          >
            <Check className="mr-2 h-5 w-5" />
            Knew It
          </Button>
        </div>
      )}

      {/* Keyboard hints */}
      <p className="text-center text-sm text-muted-foreground">
        Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">Space</kbd> to flip,{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">←</kbd> for didn&apos;t know,{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">→</kbd> for knew it
      </p>
    </div>
  );
}


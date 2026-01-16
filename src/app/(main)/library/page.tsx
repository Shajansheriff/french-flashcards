"use client";

import { useState, useEffect } from "react";
import { Library, Plus, BookOpen } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FlashcardCompact } from "@/components/flashcard";
import { Skeleton } from "@/components/ui/skeleton";

interface CardWithProgress {
  id: string;
  frenchWord: string;
  article: string | null;
  englishMeaning: string;
  audioNormalUrl: string;
  audioSlowUrl: string;
  userProgress: {
    status: string;
    reviewCount: number;
  };
}

export default function LibraryPage() {
  const [cards, setCards] = useState<CardWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    async function fetchCards() {
      try {
        const response = await fetch("/api/cards?scope=all");
        if (response.ok) {
          const data = await response.json();
          setCards(data);
        }
      } catch (error) {
        console.error("Error fetching cards:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchCards();
  }, []);

  const filteredCards = cards.filter((card) => {
    if (filter === "all") return true;
    return card.userProgress.status === filter;
  });

  const counts = {
    all: cards.length,
    new: cards.filter((c) => c.userProgress.status === "new").length,
    learning: cards.filter((c) => c.userProgress.status === "learning").length,
    learned: cards.filter((c) => c.userProgress.status === "learned").length,
  };

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Library className="h-8 w-8 text-primary" />
            My Library
          </h1>
          <p className="text-muted-foreground">
            All cards you&apos;re studying
          </p>
        </div>
        <div className="flex gap-2">
          {cards.length > 0 && (
            <Link href="/study">
              <Button>
                <BookOpen className="mr-2 h-4 w-4" />
                Study All
              </Button>
            </Link>
          )}
          <Link href="/create">
            <Button variant="outline">
              <Plus className="mr-2 h-4 w-4" />
              Add Card
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <Tabs defaultValue="all" onValueChange={setFilter}>
        <TabsList>
          <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
          <TabsTrigger value="new">New ({counts.new})</TabsTrigger>
          <TabsTrigger value="learning">Learning ({counts.learning})</TabsTrigger>
          <TabsTrigger value="learned">Learned ({counts.learned})</TabsTrigger>
        </TabsList>

        <TabsContent value={filter} className="mt-6">
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          ) : filteredCards.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">
                {filter === "all"
                  ? "No cards in your library yet"
                  : `No ${filter} cards`}
              </p>
              {filter === "all" && (
                <Link href="/discover">
                  <Button className="mt-4">Browse Cards</Button>
                </Link>
              )}
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredCards.map((card) => (
                <FlashcardCompact
                  key={card.id}
                  frenchWord={card.frenchWord}
                  article={card.article}
                  englishMeaning={card.englishMeaning}
                  audioNormalUrl={card.audioNormalUrl}
                  audioSlowUrl={card.audioSlowUrl}
                  status={card.userProgress.status as "new" | "learning" | "learned"}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}


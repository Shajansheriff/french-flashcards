"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { FolderOpen, BookOpen, Plus, Trash2, Settings } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { FlashcardCompact } from "@/components/flashcard";
import { Skeleton } from "@/components/ui/skeleton";

interface CollectionData {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string;
  cardCount: number;
  learnedCount: number;
  cards: Array<{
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
  }>;
}

export default function CollectionPage() {
  const params = useParams();
  const router = useRouter();
  const [collection, setCollection] = useState<CollectionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCollection() {
      try {
        const response = await fetch(`/api/collections/${params.id}`);
        if (response.ok) {
          const data = await response.json();
          setCollection(data);
        }
      } catch (error) {
        console.error("Error fetching collection:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchCollection();
  }, [params.id]);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this collection?")) return;

    try {
      const response = await fetch(`/api/collections/${params.id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        router.push("/library");
      }
    } catch (error) {
      console.error("Error deleting collection:", error);
    }
  };

  if (loading) {
    return (
      <div className="container py-8">
        <Skeleton className="h-12 w-64 mb-4" />
        <Skeleton className="h-6 w-48 mb-8" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="container py-8">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">Collection not found</p>
          <Button className="mt-4" onClick={() => router.push("/library")}>
            Back to Library
          </Button>
        </Card>
      </div>
    );
  }

  const progress =
    collection.cardCount > 0
      ? (collection.learnedCount / collection.cardCount) * 100
      : 0;

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl"
              style={{ backgroundColor: collection.color + "20" }}
            >
              {collection.icon || "📁"}
            </span>
            <div>
              <h1 className="text-3xl font-bold">{collection.name}</h1>
              {collection.description && (
                <p className="text-muted-foreground">{collection.description}</p>
              )}
            </div>
          </div>

          {/* Progress */}
          <div className="flex items-center gap-4 mt-4">
            <div className="flex-1 max-w-xs space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span>
                  {collection.learnedCount} / {collection.cardCount} learned
                </span>
              </div>
              <Progress value={progress} />
            </div>
            {progress === 100 && (
              <Badge variant="success">Complete!</Badge>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          {collection.cards.length > 0 && (
            <Link href={`/study?collection=${collection.id}`}>
              <Button>
                <BookOpen className="mr-2 h-4 w-4" />
                Study
              </Button>
            </Link>
          )}
          <Button variant="outline" size="icon" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Cards */}
      {collection.cards.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground mb-4">No cards in this collection</p>
          <Link href="/discover">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Cards
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {collection.cards.map((card) => (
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
    </div>
  );
}


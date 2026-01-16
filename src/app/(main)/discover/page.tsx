import { createClient } from "@/lib/supabase/server";
import { db, flashcards, collections, collectionCards, userCardProgress } from "@/db";
import { eq, and, sql } from "drizzle-orm";
import { Compass, Plus, Copy } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FlashcardCompact } from "@/components/flashcard";

export default async function DiscoverPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Get featured (admin) collections
  const featuredCollections = await db
    .select({
      id: collections.id,
      name: collections.name,
      description: collections.description,
      icon: collections.icon,
      color: collections.color,
      cardCount: sql<number>`count(distinct ${collectionCards.cardId})`.as("card_count"),
    })
    .from(collections)
    .leftJoin(collectionCards, eq(collections.id, collectionCards.collectionId))
    .where(eq(collections.isAdminCollection, true))
    .groupBy(collections.id)
    .orderBy(collections.createdAt);

  // Get recent public cards with user progress
  const publicCards = await db
    .select({
      card: flashcards,
      progress: userCardProgress,
    })
    .from(flashcards)
    .leftJoin(
      userCardProgress,
      and(
        eq(flashcards.id, userCardProgress.cardId),
        eq(userCardProgress.userId, user.id)
      )
    )
    .where(eq(flashcards.isPublic, true))
    .orderBy(flashcards.createdAt)
    .limit(12);

  return (
    <div className="container py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Compass className="h-8 w-8 text-primary" />
            Discover
          </h1>
          <p className="text-muted-foreground">
            Explore featured collections and public flashcards
          </p>
        </div>
      </div>

      {/* Featured Collections */}
      {featuredCollections.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Featured Collections</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCollections.map((collection) => (
              <Link
                key={collection.id}
                href={`/collections/featured/${collection.id}`}
              >
                <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer group">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-xl"
                        style={{
                          backgroundColor: collection.color + "20",
                        }}
                      >
                        {collection.icon || "📚"}
                      </span>
                      <div className="flex-1">
                        <CardTitle className="text-lg group-hover:text-primary transition-colors">
                          {collection.name}
                        </CardTitle>
                        <CardDescription>
                          {collection.cardCount} cards
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {collection.description || "Explore this collection"}
                    </p>
                    <div className="mt-4 flex items-center gap-2">
                      <Badge variant="secondary" className="gap-1">
                        <Copy className="h-3 w-3" />
                        Clone
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Public Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">All Public Cards</h2>
          <Link href="/library?scope=public">
            <Button variant="outline" size="sm">
              View All
            </Button>
          </Link>
        </div>
        {publicCards.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">No public cards yet</p>
            <Link href="/create">
              <Button className="mt-4">
                <Plus className="mr-2 h-4 w-4" />
                Create First Card
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {publicCards.map(({ card, progress }) => (
              <FlashcardCompact
                key={card.id}
                frenchWord={card.frenchWord}
                article={card.article}
                englishMeaning={card.englishMeaning}
                audioNormalUrl={card.audioNormalUrl}
                audioSlowUrl={card.audioSlowUrl}
                status={(progress?.status as "new" | "learning" | "learned") || "new"}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


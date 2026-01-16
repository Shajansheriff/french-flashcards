import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, flashcards, collectionCards, userCardProgress } from "@/db";
import { eq, or, and, isNull, sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const scope = searchParams.get("scope") || "all"; // 'all', 'public', 'mine'
    const collectionId = searchParams.get("collection");
    const status = searchParams.get("status"); // 'new', 'learning', 'learned'

    let query;

    if (collectionId) {
      // Get cards in a specific collection
      query = db
        .select({
          card: flashcards,
          progress: userCardProgress,
        })
        .from(flashcards)
        .innerJoin(
          collectionCards,
          eq(flashcards.id, collectionCards.cardId)
        )
        .leftJoin(
          userCardProgress,
          and(
            eq(flashcards.id, userCardProgress.cardId),
            eq(userCardProgress.userId, user.id)
          )
        )
        .where(eq(collectionCards.collectionId, collectionId))
        .orderBy(collectionCards.sortOrder);
    } else {
      // Build scope filter
      let scopeFilter;
      switch (scope) {
        case "public":
          scopeFilter = eq(flashcards.isPublic, true);
          break;
        case "mine":
          scopeFilter = eq(flashcards.createdByUserId, user.id);
          break;
        default: // 'all'
          scopeFilter = or(
            eq(flashcards.isPublic, true),
            eq(flashcards.createdByUserId, user.id)
          );
      }

      query = db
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
        .where(scopeFilter)
        .orderBy(flashcards.createdAt);
    }

    const results = await query;

    // Filter by status if provided
    let cards = results.map((r) => ({
      ...r.card,
      userProgress: r.progress || { status: "new", reviewCount: 0 },
    }));

    if (status) {
      cards = cards.filter((c) => c.userProgress.status === status);
    }

    return NextResponse.json(cards);
  } catch (error) {
    console.error("Get cards error:", error);
    return NextResponse.json(
      { error: "Failed to fetch cards" },
      { status: 500 }
    );
  }
}


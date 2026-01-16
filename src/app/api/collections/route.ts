import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, collections, collectionCards, flashcards, userCardProgress, users } from "@/db";
import { eq, or, and, count, sql } from "drizzle-orm";
import { createCollectionSchema } from "@/lib/validations/collection";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const scope = searchParams.get("scope") || "all"; // 'all', 'mine', 'admin'

    let whereClause;
    switch (scope) {
      case "mine":
        whereClause = eq(collections.userId, user.id);
        break;
      case "admin":
        whereClause = eq(collections.isAdminCollection, true);
        break;
      default: // 'all'
        whereClause = or(
          eq(collections.userId, user.id),
          eq(collections.isAdminCollection, true)
        );
    }

    // Get collections with card count and learned count
    const collectionsData = await db
      .select({
        collection: collections,
        cardCount: sql<number>`count(distinct ${collectionCards.cardId})`.as("card_count"),
      })
      .from(collections)
      .leftJoin(collectionCards, eq(collections.id, collectionCards.collectionId))
      .where(whereClause)
      .groupBy(collections.id)
      .orderBy(collections.createdAt);

    // Get learned counts per collection for this user
    const learnedCounts = await db
      .select({
        collectionId: collectionCards.collectionId,
        learnedCount: sql<number>`count(case when ${userCardProgress.status} = 'learned' then 1 end)`.as("learned_count"),
      })
      .from(collectionCards)
      .leftJoin(
        userCardProgress,
        and(
          eq(collectionCards.cardId, userCardProgress.cardId),
          eq(userCardProgress.userId, user.id)
        )
      )
      .groupBy(collectionCards.collectionId);

    const learnedMap = new Map(
      learnedCounts.map((lc) => [lc.collectionId, lc.learnedCount || 0])
    );

    const result = collectionsData.map((c) => ({
      ...c.collection,
      cardCount: Number(c.cardCount) || 0,
      learnedCount: learnedMap.get(c.collection.id) || 0,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Get collections error:", error);
    return NextResponse.json(
      { error: "Failed to fetch collections" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parseResult = createCollectionSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0].message },
        { status: 400 }
      );
    }

    // Sync user to users table if not exists
    await db
      .insert(users)
      .values({
        id: user.id,
        email: user.email!,
        isAdmin: false,
      })
      .onConflictDoNothing();

    const [newCollection] = await db
      .insert(collections)
      .values({
        userId: user.id,
        isAdminCollection: false,
        ...parseResult.data,
      })
      .returning();

    return NextResponse.json(newCollection, { status: 201 });
  } catch (error) {
    console.error("Create collection error:", error);
    return NextResponse.json(
      { error: "Failed to create collection" },
      { status: 500 }
    );
  }
}


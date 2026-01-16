import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, collections, collectionCards, flashcards, userCardProgress } from "@/db";
import { eq, and, sql } from "drizzle-orm";
import { updateCollectionSchema } from "@/lib/validations/collection";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get collection
    const [collection] = await db
      .select()
      .from(collections)
      .where(eq(collections.id, id));

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    // Check access (user owns it or it's admin collection)
    if (!collection.isAdminCollection && collection.userId !== user.id) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Get cards in collection with user's progress
    const cards = await db
      .select({
        card: flashcards,
        progress: userCardProgress,
        sortOrder: collectionCards.sortOrder,
      })
      .from(collectionCards)
      .innerJoin(flashcards, eq(collectionCards.cardId, flashcards.id))
      .leftJoin(
        userCardProgress,
        and(
          eq(flashcards.id, userCardProgress.cardId),
          eq(userCardProgress.userId, user.id)
        )
      )
      .where(eq(collectionCards.collectionId, id))
      .orderBy(collectionCards.sortOrder);

    const cardCount = cards.length;
    const learnedCount = cards.filter(
      (c) => c.progress?.status === "learned"
    ).length;

    return NextResponse.json({
      ...collection,
      cardCount,
      learnedCount,
      cards: cards.map((c) => ({
        ...c.card,
        userProgress: c.progress || { status: "new", reviewCount: 0 },
        sortOrder: c.sortOrder,
      })),
    });
  } catch (error) {
    console.error("Get collection error:", error);
    return NextResponse.json(
      { error: "Failed to fetch collection" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check ownership
    const [collection] = await db
      .select()
      .from(collections)
      .where(eq(collections.id, id));

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    if (collection.userId !== user.id) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const body = await request.json();
    const parseResult = updateCollectionSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(collections)
      .set(parseResult.data)
      .where(eq(collections.id, id))
      .returning();

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update collection error:", error);
    return NextResponse.json(
      { error: "Failed to update collection" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check ownership
    const [collection] = await db
      .select()
      .from(collections)
      .where(eq(collections.id, id));

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    if (collection.userId !== user.id) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    await db.delete(collections).where(eq(collections.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete collection error:", error);
    return NextResponse.json(
      { error: "Failed to delete collection" },
      { status: 500 }
    );
  }
}


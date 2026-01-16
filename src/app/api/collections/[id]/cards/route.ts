import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, collections, collectionCards } from "@/db";
import { eq, and, inArray } from "drizzle-orm";
import {
  addCardsToCollectionSchema,
  removeCardsFromCollectionSchema,
} from "@/lib/validations/collection";

export async function POST(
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
    const parseResult = addCardsToCollectionSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const { cardIds } = parseResult.data;

    // Get current max sort order
    const existing = await db
      .select({ sortOrder: collectionCards.sortOrder })
      .from(collectionCards)
      .where(eq(collectionCards.collectionId, id))
      .orderBy(collectionCards.sortOrder);

    const maxOrder = existing.length > 0 ? existing[existing.length - 1].sortOrder : 0;

    // Insert cards
    await db
      .insert(collectionCards)
      .values(
        cardIds.map((cardId, index) => ({
          collectionId: id,
          cardId,
          sortOrder: maxOrder + index + 1,
        }))
      )
      .onConflictDoNothing();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Add cards error:", error);
    return NextResponse.json(
      { error: "Failed to add cards" },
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

    const body = await request.json();
    const parseResult = removeCardsFromCollectionSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const { cardIds } = parseResult.data;

    await db
      .delete(collectionCards)
      .where(
        and(
          eq(collectionCards.collectionId, id),
          inArray(collectionCards.cardId, cardIds)
        )
      );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Remove cards error:", error);
    return NextResponse.json(
      { error: "Failed to remove cards" },
      { status: 500 }
    );
  }
}


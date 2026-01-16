import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, collections, collectionCards, users } from "@/db";
import { eq } from "drizzle-orm";
import { cloneCollectionSchema } from "@/lib/validations/collection";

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
    const parseResult = cloneCollectionSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const { sourceCollectionId, newName } = parseResult.data;

    // Get source collection
    const [sourceCollection] = await db
      .select()
      .from(collections)
      .where(eq(collections.id, sourceCollectionId));

    if (!sourceCollection) {
      return NextResponse.json(
        { error: "Source collection not found" },
        { status: 404 }
      );
    }

    // Check access (must be admin collection or own collection)
    if (!sourceCollection.isAdminCollection && sourceCollection.userId !== user.id) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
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

    // Create new collection
    const [newCollection] = await db
      .insert(collections)
      .values({
        userId: user.id,
        isAdminCollection: false,
        name: newName || sourceCollection.name,
        description: sourceCollection.description,
        color: sourceCollection.color,
        icon: sourceCollection.icon,
      })
      .returning();

    // Get cards from source collection
    const sourceCards = await db
      .select()
      .from(collectionCards)
      .where(eq(collectionCards.collectionId, sourceCollectionId));

    // Add same cards to new collection
    if (sourceCards.length > 0) {
      await db.insert(collectionCards).values(
        sourceCards.map((sc) => ({
          collectionId: newCollection.id,
          cardId: sc.cardId,
          sortOrder: sc.sortOrder,
        }))
      );
    }

    return NextResponse.json(newCollection, { status: 201 });
  } catch (error) {
    console.error("Clone collection error:", error);
    return NextResponse.json(
      { error: "Failed to clone collection" },
      { status: 500 }
    );
  }
}


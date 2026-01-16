import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, flashcards, userCardProgress } from "@/db";
import { eq, and } from "drizzle-orm";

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

    // Get card with user's progress
    const [result] = await db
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
      .where(eq(flashcards.id, id));

    if (!result) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...result.card,
      userProgress: result.progress || { status: "new", reviewCount: 0 },
    });
  } catch (error) {
    console.error("Get card error:", error);
    return NextResponse.json(
      { error: "Failed to fetch card" },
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

    // Check if user owns this card (private cards only)
    const [card] = await db
      .select()
      .from(flashcards)
      .where(eq(flashcards.id, id));

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    // Only allow deleting own private cards
    if (card.isPublic || card.createdByUserId !== user.id) {
      return NextResponse.json(
        { error: "Cannot delete this card" },
        { status: 403 }
      );
    }

    await db.delete(flashcards).where(eq(flashcards.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete card error:", error);
    return NextResponse.json(
      { error: "Failed to delete card" },
      { status: 500 }
    );
  }
}


import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, cardReviews, userCardProgress, users } from "@/db";
import { eq, and } from "drizzle-orm";
import { logReviewSchema } from "@/lib/validations/review";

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
    const parseResult = logReviewSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const { cardId, result, timeSpentMs } = parseResult.data;

    // Sync user to users table if not exists
    await db
      .insert(users)
      .values({
        id: user.id,
        email: user.email!,
        isAdmin: false,
      })
      .onConflictDoNothing();

    // Get current progress
    const [currentProgress] = await db
      .select()
      .from(userCardProgress)
      .where(
        and(
          eq(userCardProgress.userId, user.id),
          eq(userCardProgress.cardId, cardId)
        )
      );

    const statusBefore = currentProgress?.status || "new";
    let statusAfter = statusBefore;

    // Determine new status based on result
    if (result === "knew_it") {
      if (statusBefore === "new" || statusBefore === "learning") {
        statusAfter = "learned";
      }
    } else {
      // didnt_know
      if (statusBefore === "new") {
        statusAfter = "learning";
      } else if (statusBefore === "learned") {
        statusAfter = "learning"; // Reset to learning if they forgot
      }
    }

    // Update or create progress
    await db
      .insert(userCardProgress)
      .values({
        userId: user.id,
        cardId,
        status: statusAfter,
        lastReviewedAt: new Date(),
        reviewCount: 1,
      })
      .onConflictDoUpdate({
        target: [userCardProgress.userId, userCardProgress.cardId],
        set: {
          status: statusAfter,
          lastReviewedAt: new Date(),
          reviewCount: (currentProgress?.reviewCount || 0) + 1,
        },
      });

    // Log the review
    const [review] = await db
      .insert(cardReviews)
      .values({
        cardId,
        userId: user.id,
        result,
        statusBefore,
        statusAfter,
        timeSpentMs,
      })
      .returning();

    return NextResponse.json({
      review,
      newStatus: statusAfter,
      reviewCount: (currentProgress?.reviewCount || 0) + 1,
    });
  } catch (error) {
    console.error("Log review error:", error);
    return NextResponse.json(
      { error: "Failed to log review" },
      { status: 500 }
    );
  }
}


import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, cardReviews, userCardProgress } from "@/db";
import { eq, and, gte, sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get today's start
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get this week's start
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());

    // Reviews today
    const [todayStats] = await db
      .select({
        count: sql<number>`count(*)`.as("count"),
        correct: sql<number>`count(case when ${cardReviews.result} = 'knew_it' then 1 end)`.as("correct"),
      })
      .from(cardReviews)
      .where(
        and(
          eq(cardReviews.userId, user.id),
          gte(cardReviews.reviewedAt, today)
        )
      );

    // Reviews this week
    const [weekStats] = await db
      .select({
        count: sql<number>`count(*)`.as("count"),
        correct: sql<number>`count(case when ${cardReviews.result} = 'knew_it' then 1 end)`.as("correct"),
      })
      .from(cardReviews)
      .where(
        and(
          eq(cardReviews.userId, user.id),
          gte(cardReviews.reviewedAt, weekStart)
        )
      );

    // All time stats
    const [allTimeStats] = await db
      .select({
        count: sql<number>`count(*)`.as("count"),
        correct: sql<number>`count(case when ${cardReviews.result} = 'knew_it' then 1 end)`.as("correct"),
      })
      .from(cardReviews)
      .where(eq(cardReviews.userId, user.id));

    // Progress breakdown
    const progressBreakdown = await db
      .select({
        status: userCardProgress.status,
        count: sql<number>`count(*)`.as("count"),
      })
      .from(userCardProgress)
      .where(eq(userCardProgress.userId, user.id))
      .groupBy(userCardProgress.status);

    const statusCounts = {
      new: 0,
      learning: 0,
      learned: 0,
    };

    progressBreakdown.forEach((p) => {
      statusCounts[p.status as keyof typeof statusCounts] = Number(p.count);
    });

    // Get cards with lowest success rate (hardest cards)
    const hardestCards = await db
      .select({
        cardId: cardReviews.cardId,
        totalReviews: sql<number>`count(*)`.as("total_reviews"),
        correct: sql<number>`count(case when ${cardReviews.result} = 'knew_it' then 1 end)`.as("correct"),
        successRate: sql<number>`
          cast(count(case when ${cardReviews.result} = 'knew_it' then 1 end) as float) / 
          nullif(count(*), 0)
        `.as("success_rate"),
      })
      .from(cardReviews)
      .where(eq(cardReviews.userId, user.id))
      .groupBy(cardReviews.cardId)
      .having(sql`count(*) >= 3`)
      .orderBy(sql`success_rate asc`)
      .limit(5);

    return NextResponse.json({
      today: {
        reviews: Number(todayStats?.count) || 0,
        correct: Number(todayStats?.correct) || 0,
      },
      week: {
        reviews: Number(weekStats?.count) || 0,
        correct: Number(weekStats?.correct) || 0,
      },
      allTime: {
        reviews: Number(allTimeStats?.count) || 0,
        correct: Number(allTimeStats?.correct) || 0,
      },
      progress: statusCounts,
      totalCards: statusCounts.new + statusCounts.learning + statusCounts.learned,
      hardestCards: hardestCards.map((hc) => ({
        cardId: hc.cardId,
        totalReviews: Number(hc.totalReviews),
        correct: Number(hc.correct),
        successRate: Number(hc.successRate) || 0,
      })),
    });
  } catch (error) {
    console.error("Get stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}


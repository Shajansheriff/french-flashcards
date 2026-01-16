"use client";

import { useState, useEffect } from "react";
import { BarChart3, Trophy, Calendar, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

interface Stats {
  today: { reviews: number; correct: number };
  week: { reviews: number; correct: number };
  allTime: { reviews: number; correct: number };
  progress: { new: number; learning: number; learned: number };
  totalCards: number;
  hardestCards: Array<{
    cardId: string;
    totalReviews: number;
    correct: number;
    successRate: number;
  }>;
}

export default function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await fetch("/api/reviews/stats");
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="container py-8">
        <Skeleton className="h-12 w-48 mb-8" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="container py-8">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">Unable to load stats</p>
        </Card>
      </div>
    );
  }

  const todayAccuracy = stats.today.reviews > 0
    ? Math.round((stats.today.correct / stats.today.reviews) * 100)
    : 0;

  const allTimeAccuracy = stats.allTime.reviews > 0
    ? Math.round((stats.allTime.correct / stats.allTime.reviews) * 100)
    : 0;

  const learningProgress = stats.totalCards > 0
    ? Math.round((stats.progress.learned / stats.totalCards) * 100)
    : 0;

  return (
    <div className="container py-8 space-y-8">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <BarChart3 className="h-8 w-8 text-primary" />
          Statistics
        </h1>
        <p className="text-muted-foreground">
          Track your French learning progress
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Today</CardDescription>
            <CardTitle className="text-3xl">{stats.today.reviews}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {stats.today.correct} correct ({todayAccuracy}%)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>This Week</CardDescription>
            <CardTitle className="text-3xl">{stats.week.reviews}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              reviews completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>All Time</CardDescription>
            <CardTitle className="text-3xl">{stats.allTime.reviews}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {allTimeAccuracy}% accuracy
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Cards Mastered</CardDescription>
            <CardTitle className="text-3xl text-emerald-500">
              {stats.progress.learned}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              out of {stats.totalCards} total
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Learning Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Learning Progress
          </CardTitle>
          <CardDescription>
            Breakdown of your vocabulary by status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Overall Progress</span>
              <span>{learningProgress}%</span>
            </div>
            <Progress value={learningProgress} className="h-3" />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="p-4 bg-blue-500/10 rounded-lg">
              <p className="text-2xl font-bold text-blue-500">{stats.progress.new}</p>
              <p className="text-sm text-muted-foreground">New Cards</p>
            </div>
            <div className="p-4 bg-amber-500/10 rounded-lg">
              <p className="text-2xl font-bold text-amber-500">{stats.progress.learning}</p>
              <p className="text-sm text-muted-foreground">Learning</p>
            </div>
            <div className="p-4 bg-emerald-500/10 rounded-lg">
              <p className="text-2xl font-bold text-emerald-500">{stats.progress.learned}</p>
              <p className="text-sm text-muted-foreground">Learned</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Achievement */}
      {stats.progress.learned >= 10 && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="flex items-center gap-4 p-6">
            <Trophy className="h-12 w-12 text-primary" />
            <div>
              <h3 className="text-lg font-semibold">
                {stats.progress.learned >= 100
                  ? "French Master!"
                  : stats.progress.learned >= 50
                  ? "Advanced Learner!"
                  : stats.progress.learned >= 25
                  ? "Making Great Progress!"
                  : "Getting Started!"}
              </h3>
              <p className="text-muted-foreground">
                You&apos;ve mastered {stats.progress.learned} French words. Keep it up!
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}


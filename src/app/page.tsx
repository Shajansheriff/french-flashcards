import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { BookOpen, Sparkles, Volume2, BarChart3 } from "lucide-react";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // If logged in, redirect to discover
  if (user) {
    redirect("/discover");
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="container flex flex-col items-center justify-center min-h-screen text-center px-4">
        <div className="space-y-6 max-w-3xl">
          <div className="text-6xl mb-4">🇫🇷</div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            Learn French with
            <span className="text-primary"> AI-Powered</span> Flashcards
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Master French vocabulary with automatically generated flashcards featuring
            native pronunciation, IPA transcriptions, and context sentences.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link href="/signup">
              <Button size="lg" className="w-full sm:w-auto">
                Get Started Free
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Sign In
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-24 max-w-5xl">
          <FeatureCard
            icon={<Sparkles className="h-8 w-8 text-primary" />}
            title="AI Generated"
            description="Enter any word and get complete flashcard data with meanings, IPA, and sentences"
          />
          <FeatureCard
            icon={<Volume2 className="h-8 w-8 text-primary" />}
            title="Dual-Speed Audio"
            description="Listen to native pronunciation at normal and slow speeds"
          />
          <FeatureCard
            icon={<BookOpen className="h-8 w-8 text-primary" />}
            title="Smart Collections"
            description="Organize vocabulary into collections and track progress"
          />
          <FeatureCard
            icon={<BarChart3 className="h-8 w-8 text-primary" />}
            title="Progress Tracking"
            description="See your learning stats and identify difficult words"
          />
        </div>

        {/* Footer */}
        <p className="text-sm text-muted-foreground mt-24">
          Built with Next.js, Supabase, and OpenAI
        </p>
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 rounded-xl border bg-card text-left">
      <div className="mb-4">{icon}</div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

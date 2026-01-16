"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAudio } from "@/hooks/use-audio";
import { Volume2, Turtle, RotateCcw } from "lucide-react";

interface FlashcardProps {
  frenchWord: string;
  article: string | null;
  englishMeaning: string;
  ipa: string;
  contextSentenceFr: string;
  contextSentenceEn: string;
  audioNormalUrl: string;
  audioSlowUrl: string;
  status?: "new" | "learning" | "learned";
  showStatus?: boolean;
  className?: string;
  onFlip?: (isFlipped: boolean) => void;
}

export function Flashcard({
  frenchWord,
  article,
  englishMeaning,
  ipa,
  contextSentenceFr,
  contextSentenceEn,
  audioNormalUrl,
  audioSlowUrl,
  status = "new",
  showStatus = true,
  className,
  onFlip,
}: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const { play, isPlaying, currentSpeed } = useAudio();

  const handleFlip = () => {
    const newFlipped = !isFlipped;
    setIsFlipped(newFlipped);
    onFlip?.(newFlipped);
  };

  const handlePlayNormal = (e: React.MouseEvent) => {
    e.stopPropagation();
    play(audioNormalUrl, audioSlowUrl, "normal");
  };

  const handlePlaySlow = (e: React.MouseEvent) => {
    e.stopPropagation();
    play(audioNormalUrl, audioSlowUrl, "slow");
  };

  const fullWord = article ? `${article} ${frenchWord}` : frenchWord;

  const statusColors = {
    new: "bg-blue-500/20 text-blue-400",
    learning: "bg-amber-500/20 text-amber-400",
    learned: "bg-emerald-500/20 text-emerald-400",
  };

  return (
    <div
      className={cn(
        "perspective cursor-pointer select-none",
        className
      )}
      onClick={handleFlip}
    >
      <div
        className={cn(
          "relative w-full h-full transition-transform duration-500 preserve-3d",
          isFlipped && "rotate-y-180"
        )}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Front of card */}
        <div
          className="absolute inset-0 w-full h-full backface-hidden"
          style={{ backfaceVisibility: "hidden" }}
        >
          <div className="flex flex-col items-center justify-center h-full rounded-2xl border bg-card p-8 shadow-xl">
            {showStatus && (
              <Badge className={cn("absolute top-4 right-4", statusColors[status])}>
                {status}
              </Badge>
            )}

            <div className="flex-1 flex flex-col items-center justify-center space-y-6">
              <h2 className="text-4xl md:text-5xl font-french font-semibold text-center text-foreground">
                {fullWord}
              </h2>

              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-12 w-12 rounded-full"
                  onClick={handlePlayNormal}
                  disabled={isPlaying && currentSpeed === "normal"}
                >
                  <Volume2 className={cn(
                    "h-5 w-5",
                    isPlaying && currentSpeed === "normal" && "animate-pulse text-primary"
                  )} />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-12 w-12 rounded-full"
                  onClick={handlePlaySlow}
                  disabled={isPlaying && currentSpeed === "slow"}
                >
                  <Turtle className={cn(
                    "h-5 w-5",
                    isPlaying && currentSpeed === "slow" && "animate-pulse text-primary"
                  )} />
                </Button>
              </div>
            </div>

            <p className="text-sm text-muted-foreground mt-auto">
              Tap to reveal answer
            </p>
          </div>
        </div>

        {/* Back of card */}
        <div
          className="absolute inset-0 w-full h-full backface-hidden rotate-y-180"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <div className="flex flex-col h-full rounded-2xl border bg-card p-8 shadow-xl">
            {showStatus && (
              <Badge className={cn("absolute top-4 right-4", statusColors[status])}>
                {status}
              </Badge>
            )}

            <div className="flex-1 flex flex-col items-center justify-center space-y-6">
              {/* French word with pronunciation */}
              <div className="text-center space-y-2">
                <h2 className="text-3xl md:text-4xl font-french font-semibold text-foreground">
                  {fullWord}
                </h2>
                <p className="text-lg text-muted-foreground font-mono">
                  {ipa}
                </p>
              </div>

              {/* English meaning */}
              <div className="text-center">
                <p className="text-2xl md:text-3xl font-medium text-primary">
                  {englishMeaning}
                </p>
              </div>

              {/* Context sentence */}
              <div className="w-full max-w-md text-center space-y-2 pt-4 border-t">
                <p className="text-lg italic text-foreground">
                  &ldquo;{contextSentenceFr}&rdquo;
                </p>
                <p className="text-sm text-muted-foreground">
                  {contextSentenceEn}
                </p>
              </div>

              {/* Audio buttons */}
              <div className="flex items-center gap-3 pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePlayNormal}
                  disabled={isPlaying && currentSpeed === "normal"}
                >
                  <Volume2 className="h-4 w-4 mr-2" />
                  Normal
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePlaySlow}
                  disabled={isPlaying && currentSpeed === "slow"}
                >
                  <Turtle className="h-4 w-4 mr-2" />
                  Slow
                </Button>
              </div>
            </div>

            <p className="text-sm text-muted-foreground text-center mt-auto">
              Tap to flip back
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Compact flashcard for grids
export function FlashcardCompact({
  frenchWord,
  article,
  englishMeaning,
  audioNormalUrl,
  audioSlowUrl,
  status = "new",
  onClick,
}: {
  frenchWord: string;
  article: string | null;
  englishMeaning: string;
  audioNormalUrl: string;
  audioSlowUrl: string;
  status?: "new" | "learning" | "learned";
  onClick?: () => void;
}) {
  const { play, isPlaying } = useAudio();
  const fullWord = article ? `${article} ${frenchWord}` : frenchWord;

  const statusColors = {
    new: "border-blue-500/30",
    learning: "border-amber-500/30",
    learned: "border-emerald-500/30",
  };

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    play(audioNormalUrl, audioSlowUrl, "normal");
  };

  return (
    <div
      className={cn(
        "group relative rounded-xl border-2 bg-card p-4 transition-all hover:shadow-lg cursor-pointer",
        statusColors[status]
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h3 className="text-lg font-french font-medium">{fullWord}</h3>
          <p className="text-sm text-muted-foreground">{englishMeaning}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={handlePlay}
        >
          <Volume2 className={cn("h-4 w-4", isPlaying && "animate-pulse text-primary")} />
        </Button>
      </div>
    </div>
  );
}


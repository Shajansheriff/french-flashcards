"use client";

import { useState, useRef, useCallback } from "react";

export function useAudio() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState<"normal" | "slow">("normal");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const play = useCallback(
    async (normalUrl: string, slowUrl: string, speed: "normal" | "slow" = "normal") => {
      // Stop any currently playing audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const url = speed === "normal" ? normalUrl : slowUrl;
      const audio = new Audio(url);
      audioRef.current = audio;
      setCurrentSpeed(speed);
      setIsPlaying(true);

      audio.onended = () => {
        setIsPlaying(false);
        audioRef.current = null;
      };

      audio.onerror = () => {
        setIsPlaying(false);
        audioRef.current = null;
      };

      try {
        await audio.play();
      } catch (error) {
        console.error("Error playing audio:", error);
        setIsPlaying(false);
      }
    },
    []
  );

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  return {
    play,
    stop,
    isPlaying,
    currentSpeed,
  };
}


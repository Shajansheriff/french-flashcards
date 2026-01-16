import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { db, flashcards, users } from "@/db";
import { eq } from "drizzle-orm";
import { enrichRequestSchema } from "@/lib/validations/flashcard";
import { generateFlashcardData, generateAudio } from "@/lib/openai";

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse and validate request body
    const body = await request.json();
    const parseResult = enrichRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const { word, isPublic } = parseResult.data;

    // Generate flashcard data using GPT-4o
    const cardData = await generateFlashcardData(word);

    // Generate the full French phrase for audio (with article if applicable)
    const audioPhrase = cardData.article
      ? `${cardData.article} ${cardData.frenchWord}`
      : cardData.frenchWord;

    // Generate audio files
    const { normal, slow } = await generateAudio(audioPhrase);

    // Upload audio files to Supabase Storage
    const serviceSupabase = await createServiceClient();
    const timestamp = Date.now();
    const normalFileName = `${user.id}/${timestamp}_normal.mp3`;
    const slowFileName = `${user.id}/${timestamp}_slow.mp3`;

    const [normalUpload, slowUpload] = await Promise.all([
      serviceSupabase.storage.from("audio").upload(normalFileName, normal, {
        contentType: "audio/mpeg",
        upsert: true,
      }),
      serviceSupabase.storage.from("audio").upload(slowFileName, slow, {
        contentType: "audio/mpeg",
        upsert: true,
      }),
    ]);

    if (normalUpload.error || slowUpload.error) {
      console.error("Upload error:", normalUpload.error || slowUpload.error);
      return NextResponse.json(
        { error: "Failed to upload audio files" },
        { status: 500 }
      );
    }

    // Get public URLs
    const { data: normalUrl } = serviceSupabase.storage
      .from("audio")
      .getPublicUrl(normalFileName);
    const { data: slowUrl } = serviceSupabase.storage
      .from("audio")
      .getPublicUrl(slowFileName);

    // Sync user to users table if not exists
    await db
      .insert(users)
      .values({
        id: user.id,
        email: user.email!,
        isAdmin: false,
      })
      .onConflictDoNothing();

    // Insert flashcard into database
    const [newCard] = await db
      .insert(flashcards)
      .values({
        createdByUserId: isPublic ? null : user.id,
        isPublic,
        frenchWord: cardData.frenchWord,
        article: cardData.article,
        englishMeaning: cardData.englishMeaning,
        ipa: cardData.ipa,
        contextSentenceFr: cardData.contextSentenceFr,
        contextSentenceEn: cardData.contextSentenceEn,
        audioNormalUrl: normalUrl.publicUrl,
        audioSlowUrl: slowUrl.publicUrl,
      })
      .returning();

    return NextResponse.json(newCard, { status: 201 });
  } catch (error) {
    console.error("Enrich error:", error);
    return NextResponse.json(
      { error: "Failed to create flashcard" },
      { status: 500 }
    );
  }
}


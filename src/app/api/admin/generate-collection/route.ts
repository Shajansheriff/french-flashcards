import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { db, users, flashcards, collections, collectionCards } from "@/db";
import { eq } from "drizzle-orm";
import { generateCollectionSchema } from "@/lib/validations/collection";
import { generateCollectionCards, generateAudio } from "@/lib/openai";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin
    const [dbUser] = await db.select().from(users).where(eq(users.id, user.id));

    if (!dbUser?.isAdmin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parseResult = generateCollectionSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const { theme, cardCount, description, color, icon } = parseResult.data;

    // Generate card data using GPT-4o
    const cardsData = await generateCollectionCards(theme, cardCount);

    const serviceSupabase = await createServiceClient();
    const createdCards = [];

    // Process each card
    for (let i = 0; i < cardsData.length; i++) {
      const cardData = cardsData[i];

      // Generate audio phrase
      const audioPhrase = cardData.article
        ? `${cardData.article} ${cardData.frenchWord}`
        : cardData.frenchWord;

      // Generate audio files
      const { normal, slow } = await generateAudio(audioPhrase);

      // Upload audio files
      const timestamp = Date.now();
      const normalFileName = `admin/${timestamp}_${i}_normal.mp3`;
      const slowFileName = `admin/${timestamp}_${i}_slow.mp3`;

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
        continue;
      }

      // Get public URLs
      const { data: normalUrl } = serviceSupabase.storage
        .from("audio")
        .getPublicUrl(normalFileName);
      const { data: slowUrl } = serviceSupabase.storage
        .from("audio")
        .getPublicUrl(slowFileName);

      // Insert flashcard
      const [newCard] = await db
        .insert(flashcards)
        .values({
          createdByUserId: null, // Admin/public card
          isPublic: true,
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

      createdCards.push(newCard);
    }

    // Create the collection
    const [newCollection] = await db
      .insert(collections)
      .values({
        userId: null, // Admin collection
        isAdminCollection: true,
        name: theme,
        description: description || `French vocabulary for ${theme}`,
        color,
        icon,
      })
      .returning();

    // Add cards to collection
    if (createdCards.length > 0) {
      await db.insert(collectionCards).values(
        createdCards.map((card, index) => ({
          collectionId: newCollection.id,
          cardId: card.id,
          sortOrder: index,
        }))
      );
    }

    return NextResponse.json(
      {
        collection: newCollection,
        cardsCreated: createdCards.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Generate collection error:", error);
    return NextResponse.json(
      { error: "Failed to generate collection" },
      { status: 500 }
    );
  }
}


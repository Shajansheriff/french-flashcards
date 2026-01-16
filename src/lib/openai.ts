import OpenAI from "openai";

// Create OpenAI client
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// TTS voice options
export const TTS_VOICE = "alloy" as const;
export const TTS_MODEL = "tts-1" as const;

// Generate audio at normal and slow speed
export async function generateAudio(
  text: string
): Promise<{ normal: Buffer; slow: Buffer }> {
  // Generate normal speed audio (1.0)
  const normalResponse = await openai.audio.speech.create({
    model: TTS_MODEL,
    voice: TTS_VOICE,
    input: text,
    speed: 1.0,
  });

  // Generate slow speed audio (0.75)
  const slowResponse = await openai.audio.speech.create({
    model: TTS_MODEL,
    voice: TTS_VOICE,
    input: text,
    speed: 0.75,
  });

  const normalBuffer = Buffer.from(await normalResponse.arrayBuffer());
  const slowBuffer = Buffer.from(await slowResponse.arrayBuffer());

  return {
    normal: normalBuffer,
    slow: slowBuffer,
  };
}

// Flashcard data structure from GPT
export interface FlashcardAIResponse {
  article: string | null;
  frenchWord: string;
  englishMeaning: string;
  ipa: string;
  contextSentenceFr: string;
  contextSentenceEn: string;
}

// Generate flashcard data using GPT-4o
export async function generateFlashcardData(
  word: string
): Promise<FlashcardAIResponse> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are a French language expert. Generate flashcard data for French vocabulary words.
        
Return a JSON object with these fields:
- article: The French article (le, la, l', un, une) if it's a noun, or null if not applicable
- frenchWord: The French word (without article)
- englishMeaning: Clear English translation
- ipa: IPA phonetic transcription of the French word
- contextSentenceFr: A natural French sentence using the word
- contextSentenceEn: English translation of the context sentence

Be accurate with gender and IPA transcription.`,
      },
      {
        role: "user",
        content: `Generate flashcard data for: "${word}"`,
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }

  return JSON.parse(content) as FlashcardAIResponse;
}

// Generate multiple flashcards for a theme
export async function generateCollectionCards(
  theme: string,
  count: number
): Promise<FlashcardAIResponse[]> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are a French language expert creating vocabulary flashcards.
        
Generate ${count} French vocabulary words related to the theme. Return a JSON object with a "cards" array.

Each card should have:
- article: The French article (le, la, l', un, une) if it's a noun, or null if not applicable
- frenchWord: The French word (without article)
- englishMeaning: Clear English translation
- ipa: IPA phonetic transcription
- contextSentenceFr: A natural French sentence using the word
- contextSentenceEn: English translation of the context sentence

Include a mix of nouns, verbs, and adjectives where appropriate for the theme.
Be accurate with gender and IPA transcription.
Make the vocabulary useful for everyday conversation.`,
      },
      {
        role: "user",
        content: `Generate ${count} flashcards for the theme: "${theme}"`,
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.8,
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }

  const parsed = JSON.parse(content);
  return parsed.cards as FlashcardAIResponse[];
}


# French Flashcards 🇫🇷

An AI-powered French language learning application with automatically generated flashcards, dual-speed audio pronunciation, and progress tracking.

## Features

- **AI-Generated Flashcards**: Enter any French word and get complete card data with:
  - Article (le/la/un/une)
  - English meaning
  - IPA phonetic transcription
  - Context sentence in French and English
  - Native pronunciation audio at normal and slow speeds

- **Playlist-Style Collections**: Organize vocabulary like music playlists
  - Create personal collections
  - Clone featured collections from admins
  - Track progress per collection

- **Study Mode**: Interactive flashcard study with:
  - Card flip animation
  - "Knew it" / "Didn't know" rating
  - Session statistics
  - Keyboard navigation

- **Progress Tracking**: Full learning analytics
  - Per-card learning status (new/learning/learned)
  - Review history
  - Daily/weekly stats
  - Identify difficult words

- **Admin Dashboard**: For content creators
  - Generate entire collections with AI
  - Bulk card creation
  - Manage featured content

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **UI Components**: Shadcn UI, Radix UI, Lucide Icons
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL)
- **ORM**: Drizzle ORM
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage (for audio files)
- **AI**: OpenAI GPT-4o (card generation), TTS-1 (audio)
- **Validation**: Zod

## Getting Started

See [setup.md](./setup.md) for detailed setup instructions.

### Quick Start

1. Clone the repository
2. Install dependencies: `npm install`
3. Create `.env.local` with your credentials (Supabase + OpenAI)
4. Run database migrations: `npm run db:push`
5. Start development server: `npm run dev`
6. Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── app/
│   ├── (auth)/          # Login/Signup pages
│   ├── (main)/          # Main app pages (Discover, Library, Study, etc.)
│   ├── (admin)/         # Admin dashboard
│   └── api/             # API routes
├── components/
│   ├── ui/              # Shadcn UI components
│   ├── flashcard.tsx    # Flashcard component with flip animation
│   └── sidebar.tsx      # Navigation sidebar
├── db/
│   ├── schema.ts        # Drizzle ORM schema
│   └── index.ts         # Database client
├── lib/
│   ├── supabase/        # Supabase clients
│   ├── openai.ts        # OpenAI integration
│   └── validations/     # Zod schemas
└── hooks/
    └── use-audio.ts     # Audio playback hook
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:generate` - Generate database migrations
- `npm run db:push` - Push migrations to database
- `npm run db:studio` - Open Drizzle Studio (database GUI)
- `npm run lint` - Run ESLint

## License

MIT

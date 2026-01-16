# French Flashcards - Setup Guide

Complete setup instructions to get the French Flashcard app running locally.

## Prerequisites

Before starting, ensure you have:

- [ ] Node.js 18+ installed (20+ recommended)
- [ ] npm or pnpm package manager
- [ ] A Supabase account (free tier works)
- [ ] An OpenAI account with API access
- [ ] Git installed

---

## Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click **"New Project"**
3. Fill in:
   - **Name:** `french-flashcards`
   - **Database Password:** (save this securely - you'll need it later)
   - **Region:** Choose the region closest to you
4. Wait for project to be created (~2 minutes)

### Get Your Credentials

1. Go to **Project Settings** → **API**
2. Copy these values (you'll need them for `.env.local`):
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

3. Go to **Project Settings** → **Database**
4. Copy the **Connection string** (URI format) → `DATABASE_URL`
   - ⚠️ Replace `[YOUR-PASSWORD]` with your database password

---

## Step 2: Configure Storage Bucket

1. In Supabase dashboard, go to **Storage**
2. Click **"New bucket"**
3. Create bucket:
   - **Name:** `audio`
   - **Public bucket:** ✅ Enabled (toggle on)
4. Click **"Create bucket"**

### Set Storage Policies

1. Click on the `audio` bucket
2. Go to **Policies** tab
3. Click **"New Policy"** → **"For full customization"**

**Policy 1 - Allow public read:**
- Policy name: `Public Read`
- Allowed operation: `SELECT`
- Target roles: (leave empty for public access)
- Policy definition: `true`

**Policy 2 - Allow authenticated uploads:**
- Policy name: `Authenticated Upload`
- Allowed operation: `INSERT`
- Target roles: `authenticated`
- Policy definition: `true`

---

## Step 3: Configure Authentication

1. Go to **Authentication** → **Providers**
2. Ensure **Email** provider is enabled (it should be by default)
3. (Optional) Enable OAuth providers like Google or GitHub

### Configure Auth URLs

1. Go to **Authentication** → **URL Configuration**
2. Set:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** Add `http://localhost:3000/api/auth/callback`

---

## Step 4: Get OpenAI API Key

1. Go to [platform.openai.com](https://platform.openai.com)
2. Sign in or create an account
3. Go to **API Keys** → **"Create new secret key"**
4. Name it (e.g., "French Flashcards")
5. Copy the key → `OPENAI_API_KEY`

### Verify API Access

Ensure your OpenAI account has access to:
- **GPT-4o** (for card data generation)
- **TTS-1** (for audio generation)

> **Note:** You'll need billing enabled on your OpenAI account for API usage.

---

## Step 5: Configure Local Environment

1. Clone the repository (if you haven't already):
   ```bash
   git clone <repository-url>
   cd french-flashcards
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env.local` file:
   ```bash
   cp .env.local.example .env.local
   ```

4. Open `.env.local` and fill in your credentials:
   ```env
   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   DATABASE_URL=postgresql://postgres:YOUR-PASSWORD@db.your-project-id.supabase.co:5432/postgres

   # OpenAI
   OPENAI_API_KEY=sk-...
   ```

---

## Step 6: Run Database Migrations

1. Generate migrations from schema:
   ```bash
   npm run db:generate
   ```

2. Push migrations to Supabase:
   ```bash
   npm run db:push
   ```

3. Verify in Supabase dashboard:
   - Go to **Table Editor**
   - You should see tables: `users`, `flashcards`, `collections`, `collection_cards`, `user_card_progress`, `card_reviews`

### Apply Row Level Security (RLS)

Run this SQL in Supabase **SQL Editor** (click "SQL Editor" in the left sidebar):

```sql
-- Enable RLS on all tables
ALTER TABLE flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_card_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE card_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Flashcards: see public OR own private cards
CREATE POLICY "View accessible cards" ON flashcards
  FOR SELECT USING (is_public = true OR created_by_user_id = auth.uid());

CREATE POLICY "Create own cards" ON flashcards
  FOR INSERT WITH CHECK (created_by_user_id = auth.uid() OR created_by_user_id IS NULL);

CREATE POLICY "Delete own private cards" ON flashcards
  FOR DELETE USING (created_by_user_id = auth.uid() AND is_public = false);

-- Collections: users manage their own + view admin collections
CREATE POLICY "View collections" ON collections
  FOR SELECT USING (user_id = auth.uid() OR is_admin_collection = true);

CREATE POLICY "Manage own collections" ON collections
  FOR ALL USING (user_id = auth.uid());

-- Collection cards: if user owns collection OR admin collection
CREATE POLICY "View collection cards" ON collection_cards
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM collections WHERE id = collection_id AND (user_id = auth.uid() OR is_admin_collection = true))
  );

CREATE POLICY "Manage own collection cards" ON collection_cards
  FOR ALL USING (
    EXISTS (SELECT 1 FROM collections WHERE id = collection_id AND user_id = auth.uid())
  );

-- Progress: users manage their own
CREATE POLICY "Manage own progress" ON user_card_progress
  FOR ALL USING (user_id = auth.uid());

-- Reviews: users manage their own
CREATE POLICY "Manage own reviews" ON card_reviews
  FOR ALL USING (user_id = auth.uid());

-- Users: view own profile
CREATE POLICY "View own profile" ON users
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "Update own profile" ON users
  FOR UPDATE USING (id = auth.uid());
```

---

## Step 7: Start Development Server

1. Start the app:
   ```bash
   npm run dev
   ```

2. Open [http://localhost:3000](http://localhost:3000) in your browser

3. Create your account via the Sign Up page

---

## Step 8: Set Up Admin Access

After creating your account, you need to grant yourself admin access to use the Admin Dashboard.

1. In Supabase **SQL Editor**, run:
   ```sql
   UPDATE users 
   SET is_admin = true 
   WHERE email = 'your-email@example.com';
   ```
   (Replace `your-email@example.com` with your actual email)

2. Refresh the app in your browser

3. You should now see **"Admin Dashboard"** in the sidebar

---

## Step 9: Generate Starter Collections

Now use the Admin Dashboard to create initial content for users:

1. Go to **Admin Dashboard** → **Generate Collection**

2. Create these starter collections:

   | Theme | Card Count | Icon | Color |
   |-------|------------|------|-------|
   | Greetings & Basics | 15 | 👋 | Blue |
   | Food & Dining | 20 | 🍎 | Red |
   | Travel Essentials | 18 | ✈️ | Green |
   | Numbers & Time | 25 | 🔢 | Purple |
   | Family & People | 15 | 👨‍👩‍👧 | Orange |

3. For each collection:
   - Enter the theme name
   - Set the card count using the slider
   - Add a description (e.g., "Essential greetings and basic French phrases")
   - Choose an icon and color
   - Click **"Generate Collection"**
   - Wait for AI to create cards (~30-60 seconds per collection)

4. Verify collections appear on the **Discover** page

---

## Troubleshooting

### "Invalid API Key" Error
- Double-check your `OPENAI_API_KEY` in `.env.local`
- Ensure billing is enabled on your OpenAI account
- Verify you have access to GPT-4o and TTS-1 models

### "Database connection failed"
- Verify `DATABASE_URL` is correct
- Make sure you replaced `[YOUR-PASSWORD]` with your actual database password
- Check that your IP is allowed in Supabase (Project Settings → Database → Connection Pooling)

### Audio files not uploading
- Verify the `audio` storage bucket exists
- Check that the bucket is set to public
- Verify storage policies are created correctly

### "Unauthorized" on admin pages
- Make sure you ran the SQL to set `is_admin = true`
- Verify you're logged in with the correct email
- Try clearing browser cache and refreshing
- Check the `users` table in Supabase to confirm `is_admin` is `true`

### Cards not appearing
- Check Supabase Table Editor for data
- Verify RLS policies are applied (all tables should show "RLS enabled")
- Check browser console (F12) for API errors

### Sign up not working
- Check Authentication → URL Configuration in Supabase
- Verify Site URL is set to `http://localhost:3000`
- Check that email confirmation is disabled for development (Authentication → Email Templates)

---

## Production Deployment (Vercel)

When you're ready to deploy to production:

1. Push your code to GitHub

2. Go to [vercel.com](https://vercel.com) and import your project

3. Add all environment variables from `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DATABASE_URL`
   - `OPENAI_API_KEY`

4. Update Supabase Authentication settings:
   - **Site URL:** `https://your-app.vercel.app`
   - **Redirect URLs:** Add `https://your-app.vercel.app/api/auth/callback`

5. Deploy!

---

## Useful Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Generate database migrations
npm run db:generate

# Push migrations to database
npm run db:push

# Open Drizzle Studio (database GUI)
npm run db:studio

# Run linting
npm run lint
```

---

## Need Help?

If you encounter issues not covered here:
1. Check the browser console for errors (F12 → Console)
2. Check the terminal running `npm run dev` for server errors
3. Verify all environment variables are set correctly
4. Check Supabase logs (Database → Logs)


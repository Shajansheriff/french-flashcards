import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db, users } from "@/db";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/discover";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // Sync user to our users table
      try {
        await db
          .insert(users)
          .values({
            id: data.user.id,
            email: data.user.email!,
            isAdmin: false,
          })
          .onConflictDoNothing();
      } catch (e) {
        console.error("Error syncing user:", e);
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?error=auth_callback_error`);
}


import { createClient } from "@/lib/supabase/server";
import { db, users } from "@/db";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check if user is admin
  const [dbUser] = await db.select().from(users).where(eq(users.id, user.id));

  if (!dbUser?.isAdmin) {
    redirect("/discover");
  }

  return <>{children}</>;
}


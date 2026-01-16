import { createClient } from "@/lib/supabase/server";
import { db, collections, users, userCardProgress } from "@/db";
import { eq, and, or, sql } from "drizzle-orm";
import { Sidebar } from "@/components/sidebar";
import { redirect } from "next/navigation";

export default async function MainLayout({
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

  // Sync user to database if not exists
  await db
    .insert(users)
    .values({
      id: user.id,
      email: user.email!,
      isAdmin: false,
    })
    .onConflictDoNothing();

  // Check if user is admin
  const [dbUser] = await db.select().from(users).where(eq(users.id, user.id));
  const isAdmin = dbUser?.isAdmin || false;

  // Get user's collections with counts
  const userCollections = await db
    .select({
      id: collections.id,
      name: collections.name,
      icon: collections.icon,
      color: collections.color,
      isAdminCollection: collections.isAdminCollection,
      cardCount: sql<number>`count(distinct cc.card_id)`.as("card_count"),
      learnedCount: sql<number>`count(case when ucp.status = 'learned' then 1 end)`.as("learned_count"),
    })
    .from(collections)
    .leftJoin(
      sql`collection_cards cc`,
      sql`${collections.id} = cc.collection_id`
    )
    .leftJoin(
      sql`user_card_progress ucp`,
      sql`cc.card_id = ucp.card_id AND ucp.user_id = ${user.id}`
    )
    .where(eq(collections.userId, user.id))
    .groupBy(collections.id);

  // Get admin collections with counts
  const adminCollections = await db
    .select({
      id: collections.id,
      name: collections.name,
      icon: collections.icon,
      color: collections.color,
      isAdminCollection: collections.isAdminCollection,
      cardCount: sql<number>`count(distinct cc.card_id)`.as("card_count"),
      learnedCount: sql<number>`count(case when ucp.status = 'learned' then 1 end)`.as("learned_count"),
    })
    .from(collections)
    .leftJoin(
      sql`collection_cards cc`,
      sql`${collections.id} = cc.collection_id`
    )
    .leftJoin(
      sql`user_card_progress ucp`,
      sql`cc.card_id = ucp.card_id AND ucp.user_id = ${user.id}`
    )
    .where(eq(collections.isAdminCollection, true))
    .groupBy(collections.id);

  // Get library stats
  const [libraryStats] = await db
    .select({
      total: sql<number>`count(*)`.as("total"),
      learned: sql<number>`count(case when ${userCardProgress.status} = 'learned' then 1 end)`.as("learned"),
    })
    .from(userCardProgress)
    .where(eq(userCardProgress.userId, user.id));

  const formattedUserCollections = userCollections.map((c) => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    color: c.color,
    cardCount: Number(c.cardCount) || 0,
    learnedCount: Number(c.learnedCount) || 0,
    isAdminCollection: c.isAdminCollection,
  }));

  const formattedAdminCollections = adminCollections.map((c) => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    color: c.color,
    cardCount: Number(c.cardCount) || 0,
    learnedCount: Number(c.learnedCount) || 0,
    isAdminCollection: c.isAdminCollection,
  }));

  return (
    <div className="flex h-screen">
      <Sidebar
        collections={formattedUserCollections}
        adminCollections={formattedAdminCollections}
        isAdmin={isAdmin}
        libraryCount={Number(libraryStats?.total) || 0}
        learnedCount={Number(libraryStats?.learned) || 0}
      />
      <main className="flex-1 overflow-auto bg-background">{children}</main>
    </div>
  );
}


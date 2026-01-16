import { createClient } from "@/lib/supabase/server";
import { db, flashcards, collections, users } from "@/db";
import { eq, sql } from "drizzle-orm";
import { Settings, Plus, FolderOpen, Users, BookOpen } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Get stats
  const [cardStats] = await db
    .select({
      total: sql<number>`count(*)`.as("total"),
      public: sql<number>`count(case when ${flashcards.isPublic} = true then 1 end)`.as("public"),
    })
    .from(flashcards);

  const [collectionStats] = await db
    .select({
      total: sql<number>`count(*)`.as("total"),
      admin: sql<number>`count(case when ${collections.isAdminCollection} = true then 1 end)`.as("admin"),
    })
    .from(collections);

  const [userStats] = await db
    .select({
      total: sql<number>`count(*)`.as("total"),
    })
    .from(users);

  // Get admin collections
  const adminCollections = await db
    .select()
    .from(collections)
    .where(eq(collections.isAdminCollection, true))
    .orderBy(collections.createdAt);

  return (
    <div className="container py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Settings className="h-8 w-8 text-primary" />
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground">
            Manage collections and content
          </p>
        </div>
        <Link href="/admin/generate">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Generate Collection
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Cards</CardDescription>
            <CardTitle className="text-3xl">{Number(cardStats?.total) || 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {Number(cardStats?.public) || 0} public
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Collections</CardDescription>
            <CardTitle className="text-3xl">{Number(collectionStats?.total) || 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {Number(collectionStats?.admin) || 0} featured
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Users</CardDescription>
            <CardTitle className="text-3xl">{Number(userStats?.total) || 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              registered users
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Featured Collections */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5" />
            Featured Collections
          </CardTitle>
          <CardDescription>
            Admin-created collections visible to all users
          </CardDescription>
        </CardHeader>
        <CardContent>
          {adminCollections.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No featured collections yet</p>
              <Link href="/admin/generate">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create First Collection
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {adminCollections.map((collection) => (
                <Link
                  key={collection.id}
                  href={`/collections/featured/${collection.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded text-lg"
                      style={{ backgroundColor: collection.color + "20" }}
                    >
                      {collection.icon || "📁"}
                    </span>
                    <div>
                      <p className="font-medium">{collection.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {collection.description || "No description"}
                      </p>
                    </div>
                  </div>
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Links */}
      <div className="flex gap-2">
        <Link href="/discover">
          <Button variant="outline">View as User</Button>
        </Link>
      </div>
    </div>
  );
}


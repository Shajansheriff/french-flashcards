"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  Compass,
  Library,
  Star,
  FolderOpen,
  BarChart3,
  Plus,
  Settings,
  LogOut,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface Collection {
  id: string;
  name: string;
  icon: string | null;
  color: string;
  cardCount: number;
  learnedCount: number;
  isAdminCollection: boolean;
}

interface SidebarProps {
  collections: Collection[];
  adminCollections: Collection[];
  isAdmin: boolean;
  libraryCount: number;
  learnedCount: number;
}

export function Sidebar({
  collections,
  adminCollections,
  isAdmin,
  libraryCount,
  learnedCount,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <span className="text-2xl">🇫🇷</span>
        <span className="font-semibold">French Cards</span>
      </div>

      <ScrollArea className="flex-1 px-3 py-4">
        {/* Main Navigation */}
        <div className="space-y-1">
          <NavItem
            href="/discover"
            icon={<Compass className="h-4 w-4" />}
            label="Discover"
            active={pathname === "/discover"}
          />
          <NavItem
            href="/library"
            icon={<Library className="h-4 w-4" />}
            label={`My Library (${libraryCount})`}
            active={pathname === "/library"}
            badge={learnedCount > 0 ? `${learnedCount} learned` : undefined}
          />
          <NavItem
            href="/create"
            icon={<Plus className="h-4 w-4" />}
            label="Create Card"
            active={pathname === "/create"}
          />
        </div>

        <Separator className="my-4" />

        {/* Featured Collections */}
        {adminCollections.length > 0 && (
          <>
            <div className="mb-2 px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Featured
            </div>
            <div className="space-y-1">
              {adminCollections.map((collection) => (
                <CollectionItem
                  key={collection.id}
                  collection={collection}
                  active={pathname === `/collections/featured/${collection.id}`}
                  href={`/collections/featured/${collection.id}`}
                />
              ))}
            </div>
            <Separator className="my-4" />
          </>
        )}

        {/* My Collections */}
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            My Collections
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => router.push("/collections/new")}
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        <div className="space-y-1">
          {collections.length === 0 ? (
            <p className="px-2 py-2 text-sm text-muted-foreground">
              No collections yet
            </p>
          ) : (
            collections.map((collection) => (
              <CollectionItem
                key={collection.id}
                collection={collection}
                active={pathname === `/collections/${collection.id}`}
                href={`/collections/${collection.id}`}
              />
            ))
          )}
        </div>

        <Separator className="my-4" />

        {/* Stats */}
        <NavItem
          href="/stats"
          icon={<BarChart3 className="h-4 w-4" />}
          label="Stats"
          active={pathname === "/stats"}
        />

        {/* Admin */}
        {isAdmin && (
          <>
            <Separator className="my-4" />
            <div className="mb-2 px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Admin
            </div>
            <NavItem
              href="/admin"
              icon={<Settings className="h-4 w-4" />}
              label="Dashboard"
              active={pathname.startsWith("/admin")}
            />
          </>
        )}
      </ScrollArea>

      {/* Sign Out */}
      <div className="border-t p-3">
        <Button
          variant="ghost"
          className="w-full justify-start"
          onClick={handleSignOut}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}

function NavItem({
  href,
  icon,
  label,
  active,
  badge,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
  badge?: string;
}) {
  return (
    <Link href={href}>
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          active
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
      >
        {icon}
        <span className="flex-1">{label}</span>
        {badge && (
          <span className="text-xs text-muted-foreground">{badge}</span>
        )}
      </div>
    </Link>
  );
}

function CollectionItem({
  collection,
  active,
  href,
}: {
  collection: Collection;
  active: boolean;
  href: string;
}) {
  const progress =
    collection.cardCount > 0
      ? (collection.learnedCount / collection.cardCount) * 100
      : 0;

  return (
    <Link href={href}>
      <div
        className={cn(
          "flex flex-col gap-1 rounded-lg px-3 py-2 transition-colors",
          active
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
      >
        <div className="flex items-center gap-2">
          <span
            className="flex h-5 w-5 items-center justify-center rounded text-xs"
            style={{ backgroundColor: collection.color + "20", color: collection.color }}
          >
            {collection.icon || "📁"}
          </span>
          <span className="flex-1 truncate text-sm">{collection.name}</span>
          <span className="text-xs text-muted-foreground">
            {collection.learnedCount}/{collection.cardCount}
          </span>
        </div>
        {collection.cardCount > 0 && (
          <Progress value={progress} className="h-1" />
        )}
      </div>
    </Link>
  );
}


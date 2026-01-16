import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  integer,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ============================================
// Users Table
// ============================================
export const users = pgTable("users", {
  id: uuid("id").primaryKey(), // Links to auth.users.id
  email: text("email").notNull(),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  flashcards: many(flashcards),
  collections: many(collections),
  progress: many(userCardProgress),
  reviews: many(cardReviews),
}));

// ============================================
// Flashcards Table
// ============================================
export const flashcards = pgTable("flashcards", {
  id: uuid("id").defaultRandom().primaryKey(),
  createdByUserId: uuid("created_by_user_id"), // NULL for public/admin cards
  isPublic: boolean("is_public").default(true).notNull(),
  frenchWord: text("french_word").notNull(),
  article: text("article"), // le, la, l', un, une
  englishMeaning: text("english_meaning").notNull(),
  ipa: text("ipa").notNull(),
  contextSentenceFr: text("context_sentence_fr").notNull(),
  contextSentenceEn: text("context_sentence_en").notNull(),
  audioNormalUrl: text("audio_normal_url").notNull(),
  audioSlowUrl: text("audio_slow_url").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const flashcardsRelations = relations(flashcards, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [flashcards.createdByUserId],
    references: [users.id],
  }),
  collectionCards: many(collectionCards),
  progress: many(userCardProgress),
  reviews: many(cardReviews),
}));

// ============================================
// Collections Table (Playlists)
// ============================================
export const collections = pgTable("collections", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id"), // NULL for admin collections
  isAdminCollection: boolean("is_admin_collection").default(false).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").default("#6366f1").notNull(),
  icon: text("icon"), // Emoji or icon name
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const collectionsRelations = relations(collections, ({ one, many }) => ({
  user: one(users, {
    fields: [collections.userId],
    references: [users.id],
  }),
  collectionCards: many(collectionCards),
}));

// ============================================
// Collection Cards Junction Table
// ============================================
export const collectionCards = pgTable(
  "collection_cards",
  {
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => flashcards.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0).notNull(),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.collectionId, table.cardId] })]
);

export const collectionCardsRelations = relations(
  collectionCards,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionCards.collectionId],
      references: [collections.id],
    }),
    card: one(flashcards, {
      fields: [collectionCards.cardId],
      references: [flashcards.id],
    }),
  })
);

// ============================================
// User Card Progress Table
// ============================================
export const userCardProgress = pgTable(
  "user_card_progress",
  {
    userId: uuid("user_id").notNull(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => flashcards.id, { onDelete: "cascade" }),
    status: text("status").default("new").notNull(), // 'new' | 'learning' | 'learned'
    lastReviewedAt: timestamp("last_reviewed_at"),
    reviewCount: integer("review_count").default(0).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.cardId] })]
);

export const userCardProgressRelations = relations(
  userCardProgress,
  ({ one }) => ({
    user: one(users, {
      fields: [userCardProgress.userId],
      references: [users.id],
    }),
    card: one(flashcards, {
      fields: [userCardProgress.cardId],
      references: [flashcards.id],
    }),
  })
);

// ============================================
// Card Reviews Table (History Log)
// ============================================
export const cardReviews = pgTable("card_reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  cardId: uuid("card_id")
    .notNull()
    .references(() => flashcards.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),
  result: text("result").notNull(), // 'knew_it' | 'didnt_know'
  statusBefore: text("status_before").notNull(),
  statusAfter: text("status_after").notNull(),
  timeSpentMs: integer("time_spent_ms"),
  reviewedAt: timestamp("reviewed_at").defaultNow().notNull(),
});

export const cardReviewsRelations = relations(cardReviews, ({ one }) => ({
  user: one(users, {
    fields: [cardReviews.userId],
    references: [users.id],
  }),
  card: one(flashcards, {
    fields: [cardReviews.cardId],
    references: [flashcards.id],
  }),
}));

// ============================================
// Type Exports
// ============================================
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Flashcard = typeof flashcards.$inferSelect;
export type NewFlashcard = typeof flashcards.$inferInsert;

export type Collection = typeof collections.$inferSelect;
export type NewCollection = typeof collections.$inferInsert;

export type CollectionCard = typeof collectionCards.$inferSelect;
export type NewCollectionCard = typeof collectionCards.$inferInsert;

export type UserCardProgress = typeof userCardProgress.$inferSelect;
export type NewUserCardProgress = typeof userCardProgress.$inferInsert;

export type CardReview = typeof cardReviews.$inferSelect;
export type NewCardReview = typeof cardReviews.$inferInsert;


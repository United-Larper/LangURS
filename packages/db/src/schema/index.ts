import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const passages = sqliteTable(
  "passages",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    title: text("title"),
    preset: text("preset").notNull(),
    createdAt: text("created_at").notNull(),
    result: text("result").notNull(),
  },
  (table) => [index("passages_session_created_idx").on(table.sessionId, table.createdAt)],
);
export const feedback = sqliteTable("feedback", {
  id: text("id").primaryKey(),
  passageId: text("passage_id"),
  preset: text("preset").notNull(),
  userGroup: text("user_group").notNull(),
  quote: text("quote").notNull(),
  helpfulRating: integer("helpful_rating").notNull(),
  createdAt: text("created_at").notNull(),
});

import { real } from "drizzle-orm/cockroach-core";
import { int, text, unique } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-orm/zod";

import { user } from "./auth";
import { app } from "./casing";

export const location = app.table("location", {
  id: int().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  slug: text().notNull().unique(),
  description: text(),
  lat: real().notNull(),
  long: real().notNull(),
  userId: int().notNull().references(() => user.id),
  createdAt: int().notNull().$default(() => Date.now()),
  updatedAt: int().notNull().$default(() => Date.now()).$onUpdate(() => Date.now()),
}, t => [
  unique().on(t.name, t.userId),
]);

export const locationInsertSchema = createInsertSchema(location, {
  name: field => field.min(1, "Name is required").max(100, "Name must be less than 100 characters").toLowerCase(),
  description: field => field.max(1000, "Description must be less than 1000 characters"),
  lat: field => field.min(-90, "Latitude must be between -90 and 90").max(90, "Latitude must be between -90 and 90"),
  long: field => field.min(-180, "Longitude must be between -180 and 180").max(180, "Longitude must be between -180 and 180"),
}).omit({
  id: true,
  slug: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

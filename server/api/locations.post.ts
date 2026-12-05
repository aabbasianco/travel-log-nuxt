import type { DrizzleError } from "drizzle-orm";

import db from "~~/lib/db";
import { locationInsertSchema } from "~~/lib/db/schema";
import { customAlphabet } from "nanoid";
import slugify from "slug";

import { location } from "./../../lib/db/schema/location";

const nanoid = customAlphabet("1234567890abcdefghijklmnopqrstuvwxyz", 5);

export default defineEventHandler(async (event) => {
  if (!event.context.user) {
    return sendError(event, createError({
      statusCode: 401,
      statusMessage: "Unauthorized",
    }));
  }

  const result = await readValidatedBody(event, locationInsertSchema.safeParse);

  if (!result.success) {
    const statusMessage = result.error.issues.map(issue => `${issue.path.join(" ")}: ${issue.message}`).join("; ");
    const data = result.error.issues.reduce((acc, issue) => {
      acc[issue.path.join("")] = issue.message;
      return acc;
    }, {} as Record<string, string>);

    return sendError(event, createError({
      statusCode: 422,
      statusMessage,
      data,
    }));
  }

  let slug = slugify(result.data.name);

  const existingLocationName = !!(await db.query.location.findFirst({
    where: {
      name: result.data.name,
      userId: event.context.user.id,
    },
  }));

  if (existingLocationName) {
    return sendError(event, createError({
      statusCode: 409,
      statusMessage: `A location with "${result.data.name}" name already exists. Try another name or edit the existing one.`,
    }));
  }

  let existingLocationSlug = !!(await db.query.location.findFirst({
    where: { slug },
  }));

  // Low performance, but should be fine for now since we don't expect a lot of locations to be created at once. If this becomes a problem, we can switch to a different approach (e.g., using a counter or timestamp).
  while (existingLocationSlug) {
    const id = nanoid();
    const idSlug = `${slug}-${id}`;
    existingLocationSlug = !!(await db.query.location.findFirst({
      where: { slug: idSlug },
    }));
    if (!existingLocationSlug) {
      slug = idSlug;
    }
  }

  try {
    const [insertResult] = await db.insert(location).values({
      ...result.data,
      slug,
      userId: event.context.user.id,
    }).returning();
    return insertResult;
  }
  catch (e) {
    const error = e as DrizzleError;
    if (error.message.includes("Failed query: insert into")) {
      return sendError(event, createError({
        statusCode: 409,
        statusMessage: "Location name must be unique.",
      }));
    }
    console.error("Error inserting location:", error.cause);
    throw e;
  }
});

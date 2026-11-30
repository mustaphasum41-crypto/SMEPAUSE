import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  serial,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const breakTypeEnum = pgEnum("break_type", ["short", "lunch"]);
export const breakStatusEnum = pgEnum("break_status", ["active", "completed"]);

/** Roster of SMEs (employees) that can be selected in the dropdown. */
export const smes = pgTable("smes", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Immutable log of every break that was started today. */
export const breakLogs = pgTable("break_logs", {
  id: serial("id").primaryKey(),
  smeId: integer("sme_id").notNull(),
  smeName: varchar("sme_name", { length: 120 }).notNull(),
  requestedById: integer("requested_by_id"),
  requestedByName: varchar("requested_by_name", { length: 120 }),
  breakType: breakTypeEnum("break_type").notNull(),
  floor: integer("floor").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  plannedMinutes: integer("planned_minutes").notNull(),
  durationMinutes: integer("duration_minutes"),
  status: breakStatusEnum("status").notNull().default("active"),
  endedByName: varchar("ended_by_name", { length: 120 }),
  forced: boolean("forced").notNull().default(false),
  /** Operational day (07:00 -> 06:59 next day) this break belongs to. */
  dayKey: varchar("day_key", { length: 10 }).notNull(),
});

/** Single-row table used to detect the daily 07:00 reset boundary. */
export const appMeta = pgTable("app_meta", {
  id: serial("id").primaryKey(),
  currentDayKey: varchar("current_day_key", { length: 10 }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SmeRow = typeof smes.$inferSelect;
export type BreakLogRow = typeof breakLogs.$inferSelect;

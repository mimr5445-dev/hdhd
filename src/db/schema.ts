import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const constitutionMeta = pgTable("constitution_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const constitutionParts = pgTable("constitution_parts", {
  slug: text("slug").primaryKey(),
  sortOrder: integer("sort_order").notNull(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
});

export const constitutionChapters = pgTable("constitution_chapters", {
  slug: text("slug").primaryKey(),
  partSlug: text("part_slug").notNull(),
  sortOrder: integer("sort_order").notNull(),
  kicker: text("kicker").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  minutes: integer("minutes").notNull(),
  body: text("body").notNull(),
});

export const constitutionNotes = pgTable("constitution_notes", {
  id: serial("id").primaryKey(),
  chapterSlug: text("chapter_slug").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const constitutionChecks = pgTable("constitution_checks", {
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  detail: text("detail").notNull(),
  done: boolean("done").notNull().default(false),
  sortOrder: integer("sort_order").notNull(),
});

export const studioScripts = pgTable("studio_scripts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  script: text("script").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const motionProjects = pgTable("motion_projects", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  environment: text("environment").notNull(),
  scenario: text("scenario").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const constitutionLedger = pgTable("constitution_ledger", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  sortOrder: integer("sort_order").notNull(),
  seedKey: text("seed_key").unique(),
  source: text("source").notNull().default("human"),
});

export const rwsMilestones = pgTable("rws_milestones", {
  id: serial("id").primaryKey(),
  stageNo: integer("stage_no").notNull().unique(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  gateCriteria: text("gate_criteria").notNull(),
  status: text("status").notNull().default("pending"), // done | in_progress | pending
  progressPct: integer("progress_pct").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rwsTasks = pgTable("rws_tasks", {
  id: serial("id").primaryKey(),
  stageNo: integer("stage_no").notNull(),
  code: text("code").notNull().unique(),
  subsystem: text("subsystem").notNull(),
  title: text("title").notNull(),
  done: boolean("done").notNull().default(false),
  verifiedNote: text("verified_note").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const rwsAssets = pgTable("rws_assets", {
  id: serial("id").primaryKey(),
  assetId: text("asset_id").notNull().unique(),
  type: text("type").notNull(), // character | environment | vehicle | object | animation | audio | texture | material
  displayName: text("display_name").notNull(),
  sourcePath: text("source_path").notNull(),
  fileBytes: integer("file_bytes").notNull().default(0),
  bones: integer("bones").notNull().default(0),
  triangles: integer("triangles").notNull().default(0),
  clipsJson: text("clips_json").notNull().default("[]"),
  manifestJson: text("manifest_json").notNull(),
  licenseNote: text("license_note").notNull().default("غير محدد"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rwsProjects = pgTable("rws_projects", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  payloadJson: text("payload_json").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

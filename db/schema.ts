import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  int,
  json,
  bigint,
} from "drizzle-orm/mysql-core";

// ─── Auth Users (OAuth) ───
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── WhatsApp Bot Users ───
export const botUsers = mysqlTable("bot_users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }).notNull().unique(),
  status: mysqlEnum("status", ["active", "inactive"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type BotUser = typeof botUsers.$inferSelect;
export type InsertBotUser = typeof botUsers.$inferInsert;

// ─── CVs Received ───
export const cvs = mysqlTable("cvs", {
  id: serial("id").primaryKey(),
  botUserId: bigint("bot_user_id", { mode: "number", unsigned: true }).notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileUrl: varchar("file_url", { length: 500 }),
  fileType: mysqlEnum("file_type", ["pdf", "docx"]).notNull(),
  extractedText: text("extracted_text"),
  parsedData: json("parsed_data"),
  status: mysqlEnum("status", ["pending", "processing", "completed", "error"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type CV = typeof cvs.$inferSelect;
export type InsertCV = typeof cvs.$inferInsert;

// ─── Job Searches ───
export const jobSearches = mysqlTable("job_searches", {
  id: serial("id").primaryKey(),
  cvId: bigint("cv_id", { mode: "number", unsigned: true }).notNull(),
  query: varchar("query", { length: 500 }).notNull(),
  locations: json("locations"),
  status: mysqlEnum("status", ["pending", "running", "completed", "error"]).default("pending").notNull(),
  totalResults: int("total_results").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export type JobSearch = typeof jobSearches.$inferSelect;
export type InsertJobSearch = typeof jobSearches.$inferInsert;

// ─── Jobs Found ───
export const jobs = mysqlTable("jobs", {
  id: serial("id").primaryKey(),
  searchId: bigint("search_id", { mode: "number", unsigned: true }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  company: varchar("company", { length: 255 }).notNull(),
  location: varchar("location", { length: 255 }).notNull(),
  description: text("description"),
  requirements: text("requirements"),
  salary: varchar("salary", { length: 200 }),
  jobType: varchar("job_type", { length: 50 }),
  source: mysqlEnum("source", ["linkedin", "indeed", "computrabajo", "bumeran", "google_jobs"]).notNull(),
  sourceUrl: varchar("source_url", { length: 500 }).notNull(),
  postedAt: varchar("posted_at", { length: 100 }),
  relevanceScore: int("relevance_score").default(0),
  status: mysqlEnum("job_status", ["new", "sent", "dismissed"]).default("new").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;

// ─── WhatsApp Messages ───
export const whatsappMessages = mysqlTable("whatsapp_messages", {
  id: serial("id").primaryKey(),
  phone: varchar("phone", { length: 50 }).notNull(),
  message: text("message").notNull(),
  direction: mysqlEnum("direction", ["incoming", "outgoing"]).notNull(),
  messageType: mysqlEnum("message_type", ["text", "document", "image", "audio"]).default("text").notNull(),
  mediaUrl: varchar("media_url", { length: 500 }),
  fileName: varchar("file_name", { length: 255 }),
  status: mysqlEnum("msg_status", ["received", "processed", "failed"]).default("received").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type WhatsAppMessage = typeof whatsappMessages.$inferSelect;
export type InsertWhatsAppMessage = typeof whatsappMessages.$inferInsert;

// ─── Bot Settings ───
export const botSettings = mysqlTable("bot_settings", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type BotSetting = typeof botSettings.$inferSelect;
export type InsertBotSetting = typeof botSettings.$inferInsert;

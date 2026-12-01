import { isMissingSchemaObject } from "@/lib/data/mappers";

export class ScheduleSchemaError extends Error {
  constructor() {
    super(
      "Live classes and notifications are not in the database yet. Run supabase/migrations/003_live_classes_notifications.sql in the Supabase SQL editor.",
    );
    this.name = "ScheduleSchemaError";
  }
}

export function assertScheduleSchema(error: { message?: string; code?: string } | null) {
  if (isMissingSchemaObject(error)) throw new ScheduleSchemaError();
}

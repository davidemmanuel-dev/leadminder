import "server-only";
import { z } from "zod";
import { birthdayDays } from "@/lib/birthdays/dates";
import { createClient } from "@/lib/supabase/server";

const row = z.object({ id: z.string(), full_name: z.string(), phone: z.string().nullable() });
export type BirthdayClient = z.infer<typeof row>;

/** Clients whose birthday is on the business's today (at most 20). */
export async function listBirthdays(workspaceId: string, today: string): Promise<BirthdayClient[]> {
  const supabase = await createClient();
  const days = birthdayDays(today).map(({ month, day }) => `and(birthday_month.eq.${month},birthday_day.eq.${day})`);
  const { data, error } = await supabase
    .from("contacts")
    .select("id, full_name, phone")
    .eq("workspace_id", workspaceId)
    .or(days.join(","))
    .order("full_name")
    .limit(20);
  if (error) throw new Error("Could not load today's birthdays.");
  return z.array(row).parse(data);
}

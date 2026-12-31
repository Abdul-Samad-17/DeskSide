"use server";

import { getSupabaseAuthServerClient, requireAuthenticatedUser } from "@/lib/supabase/server";
import * as repository from "./repository";

// The entry points for the UI. Arguments come from the browser and are validated by the repository.

async function userClient() {
  await requireAuthenticatedUser();
  return getSupabaseAuthServerClient();
}

export async function listRecordsAction(type: unknown) {
  return repository.listRecords(await userClient(), type);
}

export async function createRecordAction(input: unknown) {
  return repository.createRecord(await userClient(), input);
}

export async function updateRecordAction(id: unknown, input: unknown) {
  return repository.updateRecord(await userClient(), id, input);
}

export async function deleteRecordAction(id: unknown) {
  return repository.deleteRecord(await userClient(), id);
}

"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  ConditionalFormattingRule,
  ConditionalFormattingRuleCreate,
  ConditionalFormattingRuleList,
  ConditionalFormattingRuleUpdate,
} from "@/sheets/conditionalFormatting/types";

const SHEETS_BASE = "/api/sheets/sheets";
const FLAT_BASE = "/api/sheets/conditional-formatting";

const sheetUrl = (sheetId: number | null | undefined): string | null =>
  sheetId != null ? `${SHEETS_BASE}/${sheetId}/conditional-formatting` : null;

/** Invalidate every conditional-formatting list cache key. */
function useInvalidateCF() {
  const { mutate } = useSWRConfig();
  return () =>
    mutate(
      (key: unknown) =>
        typeof key === "string" && key.includes("/conditional-formatting"),
    );
}

// ── Query ────────────────────────────────────────────────────────────────

/** GET …/{sheetId}/conditional-formatting → rules ordered by priority. */
export function useConditionalFormatting(sheetId: number | null | undefined) {
  const url = sheetUrl(sheetId);
  const { data, error, isLoading, mutate } =
    useSWR<ConditionalFormattingRuleList>(url, fetcher);
  return {
    rules: data?.items ?? [],
    total: data?.total ?? 0,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutations ──────────────────────────────────────────────────────────────

export function useCreateCFRule(sheetId: number | null | undefined) {
  const invalidate = useInvalidateCF();
  const url = sheetUrl(sheetId);
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ConditionalFormattingRuleCreate }) =>
      mutationFetcher<ConditionalFormattingRule>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    { onSuccess: () => invalidate() },
  );
}

export function useUpdateCFRule(ruleId: number | null | undefined) {
  const invalidate = useInvalidateCF();
  const url = ruleId != null ? `${FLAT_BASE}/${ruleId}` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ConditionalFormattingRuleUpdate }) =>
      mutationFetcher<ConditionalFormattingRule>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    { onSuccess: () => invalidate() },
  );
}

/** Update any rule by id supplied at call time — for the edit flow over a list. */
export function useUpdateCFRuleDynamic() {
  const invalidate = useInvalidateCF();
  return useSWRMutation(
    "cf-update-dynamic",
    (_key: string, { arg }: { arg: { id: number; body: ConditionalFormattingRuleUpdate } }) =>
      mutationFetcher<ConditionalFormattingRule>(`${FLAT_BASE}/${arg.id}`, {
        arg: { method: "PATCH", body: arg.body },
      }),
    { onSuccess: () => invalidate() },
  );
}

export function useDeleteCFRule(ruleId: number | null | undefined) {
  const invalidate = useInvalidateCF();
  const url = ruleId != null ? `${FLAT_BASE}/${ruleId}` : null;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<{ deleted: boolean }>(endpoint, {
        arg: { method: "DELETE" },
      }),
    { onSuccess: () => invalidate() },
  );
}

export function useReorderCFRules(sheetId: number | null | undefined) {
  const invalidate = useInvalidateCF();
  const url = sheetId != null ? `${sheetUrl(sheetId)}/reorder` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: { rule_ids: number[] } }) =>
      mutationFetcher<ConditionalFormattingRuleList>(endpoint, {
        arg: { method: "PUT", body: arg },
      }),
    { onSuccess: () => invalidate() },
  );
}

export function useClearCFRules(sheetId: number | null | undefined) {
  const invalidate = useInvalidateCF();
  const url = sheetUrl(sheetId);
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<{ deleted_count: number }>(endpoint, {
        arg: { method: "DELETE" },
      }),
    { onSuccess: () => invalidate() },
  );
}

/**
 * buildQuery.ts
 *
 * Tells Superset what to fetch from the dataset to populate the dropdown.
 * We always fetch BOTH valueColumn and labelColumn so transformProps can
 * build { value: TenantId, label: TenantName } option objects.
 */

import { buildQueryContext, QueryFormData } from '@superset-ui/core';

export default function buildQuery(formData: QueryFormData) {
  const { valueColumn, labelColumn, sortAscending } = formData;

  return buildQueryContext(formData, baseQueryObject => [
    {
      ...baseQueryObject,

      // Fetch both columns — deduped so we don't double-fetch if they're the same
      columns: Array.from(new Set([valueColumn, labelColumn])),

      // No metrics — this is a dimension-only dropdown
      metrics: [],

      // Sort by label column name (simple string form accepted by QueryFormOrderBy)
      orderby: sortAscending ? [[labelColumn as string, true] as [string, boolean]] : [],

      row_limit: 10000,

      is_distinct: true,
    },
  ]);
}

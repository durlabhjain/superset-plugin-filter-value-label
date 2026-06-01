/**
 * transformProps.ts
 *
 * Receives the raw query result from Superset and transforms it into
 * typed props consumed by SelectWithLabelFilter.
 */

import { ChartProps } from '@superset-ui/core';
import { SelectOption, ValueLabelFilterProps, ValueLabelFilterFormData } from '../types';

export default function transformProps(chartProps: ChartProps): ValueLabelFilterProps {
  const { formData, queriesData, filterState, hooks, width, height } = chartProps;

  const {
    valueColumn,
    labelColumn,
    multiSelect = true,
    defaultValue,
    placeholder = 'Select...',
    sortAscending = true,
  } = formData as unknown as ValueLabelFilterFormData;

  const rawData: Record<string, unknown>[] = queriesData[0]?.data ?? [];

  // First pass: count how many times each label appears
  const labelCount = new Map<string, number>();
  rawData.forEach(row => {
    const label = String(row[labelColumn] ?? '');
    labelCount.set(label, (labelCount.get(label) ?? 0) + 1);
  });

  // Second pass: build option objects, disambiguating duplicate labels
  const seen = new Set<string | number>();
  const options: SelectOption[] = [];

  rawData.forEach(row => {
    const rawValue = row[valueColumn] as string | number;
    const rawLabel = String(row[labelColumn] ?? '');

    if (seen.has(rawValue)) return;
    seen.add(rawValue);

    const isDuplicateLabel = (labelCount.get(rawLabel) ?? 0) > 1;

    options.push({
      value: rawValue,
      label: isDuplicateLabel ? `${rawLabel} (${rawValue})` : rawLabel,
    });
  });

  return {
    formData: formData as unknown as ValueLabelFilterFormData,
    options,
    setDataMask: hooks.setDataMask ?? (() => {}),
    filterState: filterState as ValueLabelFilterProps['filterState'],
    isRefreshing: false,
    width,
    height,
  };
}

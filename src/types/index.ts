/**
 * types/index.ts
 * Shared types for the ValueLabel filter plugin.
 */

import { DataMask as SupersetDataMask } from '@superset-ui/core';

export interface ValueLabelFilterFormData {
  /** Column whose VALUE is emitted into the WHERE clause (e.g. TenantId) */
  valueColumn: string;
  /** Column whose VALUE is shown in the dropdown (e.g. TenantName) */
  labelColumn: string;
  /** Allow selecting multiple values */
  multiSelect: boolean;
  /** Default selected values (array of valueColumn values) */
  defaultValue?: string[];
  /** Placeholder text for the dropdown */
  placeholder?: string;
  /** Sort the dropdown options alphabetically by label */
  sortAscending: boolean;
}

export interface SelectOption {
  /** The actual filter value emitted to WHERE clause — e.g. TenantId */
  value: string | number;
  /** What the user sees in the dropdown — e.g. TenantName */
  label: string;
}

export interface ValueLabelFilterProps {
  formData: ValueLabelFilterFormData;
  options: SelectOption[];
  /** Called by Superset when the user changes the selection */
  setDataMask: (dataMask: SupersetDataMask) => void;
  filterState: {
    value?: Array<string | number>;
  };
  isRefreshing: boolean;
  width: number;
  height: number;
}

// Re-export Superset's DataMask so components can import it from here
export type { SupersetDataMask as DataMask };

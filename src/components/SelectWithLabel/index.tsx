/**
 * SelectWithLabelFilter.tsx
 *
 * The dropdown component for the ValueLabel filter plugin.
 *
 * Displays labelColumn values (e.g. TenantName) to the user while emitting
 * valueColumn values (e.g. TenantId) via setDataMask into Superset's
 * cross-filter engine.
 */

import React, { useCallback, useMemo, useState } from 'react';
import { DataMask } from '@superset-ui/core';
import { ValueLabelFilterProps, SelectOption } from '../../types';

// ---------------------------------------------------------------------------
// Styles — inline so the plugin has zero external CSS dependencies
// ---------------------------------------------------------------------------
const styles = {
  container: {
    width: '100%',
    fontFamily: 'inherit',
    fontSize: '14px',
  } as React.CSSProperties,

  searchInput: {
    width: '100%',
    padding: '6px 8px',
    border: '1px solid #d9d9d9',
    borderBottom: '1px solid #f0f0f0',
    borderRadius: '4px 4px 0 0',
    outline: 'none',
    fontSize: '13px',
    boxSizing: 'border-box',
  } as React.CSSProperties,

  dropdown: {
    position: 'absolute' as const,
    zIndex: 1000,
    width: '100%',
    maxHeight: '300px',
    overflowY: 'auto' as const,
    border: '1px solid #d9d9d9',
    borderRadius: '4px',
    backgroundColor: '#fff',
    boxShadow: '0 3px 8px rgba(0,0,0,0.12)',
  } as React.CSSProperties,

  option: (isSelected: boolean, isHovered: boolean): React.CSSProperties => ({
    padding: '7px 12px',
    cursor: 'pointer',
    backgroundColor: isSelected ? '#e6f4ff' : isHovered ? '#f5f5f5' : '#fff',
    color: isSelected ? '#1677ff' : '#333',
    fontSize: '13px',
    userSelect: 'none',
  }),

  wrapper: {
    position: 'relative' as const,
    width: '100%',
  } as React.CSSProperties,

  trigger: (isEmpty: boolean): React.CSSProperties => ({
    width: '100%',
    minHeight: '32px',
    padding: '4px 28px 4px 8px',
    border: '1px solid #d9d9d9',
    borderRadius: '4px',
    backgroundColor: '#fff',
    cursor: 'pointer',
    fontSize: '13px',
    color: isEmpty ? '#bbb' : '#333',
    textAlign: 'left',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    boxSizing: 'border-box',
  }),

  chevron: {
    fontSize: '10px',
    color: '#999',
    flexShrink: 0,
  } as React.CSSProperties,

  tag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '1px 6px',
    backgroundColor: '#f0f0f0',
    borderRadius: '3px',
    fontSize: '12px',
    marginRight: '4px',
    marginBottom: '2px',
  } as React.CSSProperties,

  clearBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '11px',
    color: '#999',
    padding: '0 2px',
    lineHeight: 1,
  } as React.CSSProperties,
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function SelectWithLabelFilter({
  formData,
  options,
  setDataMask,
  filterState,
  isRefreshing,
}: ValueLabelFilterProps) {
  const { valueColumn, multiSelect, placeholder = 'Select...' } = formData;

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [hoveredValue, setHoveredValue] = useState<string | number | null>(null);

  const selectedValues: Array<string | number> = filterState?.value ?? [];

  // -------------------------------------------------------------------------
  // Filtered options based on search input
  // -------------------------------------------------------------------------
  const filteredOptions = useMemo(() => {
    if (!search) return options;
    const lower = search.toLowerCase();
    return options.filter(opt => opt.label.toLowerCase().includes(lower));
  }, [options, search]);

  // -------------------------------------------------------------------------
  // Emit selection back to Superset cross-filter engine
  // -------------------------------------------------------------------------
  const emitSelection = useCallback(
    (values: Array<string | number>) => {
      const dataMask: DataMask = {
        extraFormData: {
          filters:
            values.length > 0
              ? [{ col: valueColumn, op: 'IN', val: values }]
              : [],
        },
        filterState: {
          value: values.length > 0 ? values : null,
        },
      };
      setDataMask(dataMask);
    },
    [setDataMask, valueColumn],
  );

  // -------------------------------------------------------------------------
  // Handle option click
  // -------------------------------------------------------------------------
  const handleOptionClick = useCallback(
    (option: SelectOption) => {
      let next: Array<string | number>;

      if (multiSelect) {
        const already = selectedValues.includes(option.value);
        next = already
          ? selectedValues.filter(v => v !== option.value)
          : [...selectedValues, option.value];
      } else {
        next = selectedValues[0] === option.value ? [] : [option.value];
        setOpen(false);
      }

      emitSelection(next);
    },
    [multiSelect, selectedValues, emitSelection],
  );

  // -------------------------------------------------------------------------
  // Trigger label — shows selected option labels, not values
  // -------------------------------------------------------------------------
  const triggerContent = useMemo(() => {
    if (selectedValues.length === 0) return placeholder;

    const selectedOptions = options.filter(o => selectedValues.includes(o.value));

    if (!multiSelect) {
      return selectedOptions[0]?.label ?? placeholder;
    }

    if (selectedOptions.length <= 2) {
      return selectedOptions.map(o => (
        <span key={o.value} style={styles.tag}>
          {o.label}
          <button
            style={styles.clearBtn}
            onClick={e => {
              e.stopPropagation();
              emitSelection(selectedValues.filter(v => v !== o.value));
            }}
          >
            ×
          </button>
        </span>
      ));
    }

    return (
      <span>
        {selectedOptions.slice(0, 2).map(o => (
          <span key={o.value} style={styles.tag}>
            {o.label}
          </span>
        ))}
        <span style={{ ...styles.tag, backgroundColor: '#e6f4ff', color: '#1677ff' }}>
          +{selectedOptions.length - 2} more
        </span>
      </span>
    );
  }, [selectedValues, options, multiSelect, placeholder, emitSelection]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div style={styles.container}>
      <div style={styles.wrapper}>
        <button
          style={styles.trigger(selectedValues.length === 0)}
          onClick={() => setOpen(prev => !prev)}
          disabled={isRefreshing}
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {isRefreshing ? 'Loading...' : triggerContent}
          </span>
          <span style={styles.chevron}>{open ? '▲' : '▼'}</span>
        </button>

        {open && (
          <div style={styles.dropdown} role="listbox">
            <input
              autoFocus
              style={styles.searchInput}
              placeholder="Search..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onClick={e => e.stopPropagation()}
            />

            {filteredOptions.length === 0 ? (
              <div style={{ padding: '10px 12px', color: '#999', fontSize: '13px' }}>
                No results found
              </div>
            ) : (
              filteredOptions.map(option => {
                const isSelected = selectedValues.includes(option.value);
                const isHovered = hoveredValue === option.value;

                return (
                  <div
                    key={option.value}
                    role="option"
                    aria-selected={isSelected}
                    style={styles.option(isSelected, isHovered)}
                    onClick={() => handleOptionClick(option)}
                    onMouseEnter={() => setHoveredValue(option.value)}
                    onMouseLeave={() => setHoveredValue(null)}
                  >
                    {multiSelect && (
                      <span style={{ marginRight: '8px', fontSize: '12px' }}>
                        {isSelected ? '☑' : '☐'}
                      </span>
                    )}
                    {option.label}
                  </div>
                );
              })
            )}

            {selectedValues.length > 0 && (
              <div
                style={{
                  padding: '7px 12px',
                  borderTop: '1px solid #f0f0f0',
                  color: '#ff4d4f',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
                onClick={() => {
                  emitSelection([]);
                  setOpen(false);
                }}
              >
                ✕ Clear selection
              </div>
            )}
          </div>
        )}
      </div>

      {open && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 999 }}
          onClick={() => {
            setOpen(false);
            setSearch('');
          }}
        />
      )}
    </div>
  );
}

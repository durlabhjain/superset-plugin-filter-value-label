/**
 * controlPanel.ts
 *
 * Defines the configuration fields shown in Superset's filter config panel.
 * Users set valueColumn and labelColumn here when adding the filter to a dashboard.
 */

import { ControlPanelConfig, sharedControls } from '@superset-ui/chart-controls';

const config: ControlPanelConfig = {
  controlPanelSections: [
    {
      label: 'Column Configuration',
      expanded: true,
      controlSetRows: [
        [
          {
            name: 'valueColumn',
            config: {
              ...sharedControls.groupby,
              label: 'Value Column (WHERE clause)',
              description:
                'The column whose value is passed to the WHERE clause — e.g. TenantId. ' +
                'This is never shown to end users.',
              multi: false,
              required: true,
            },
          },
        ],
        [
          {
            name: 'labelColumn',
            config: {
              ...sharedControls.groupby,
              label: 'Label Column (dropdown display)',
              description:
                'The column shown to users in the dropdown — e.g. TenantName. ' +
                'Duplicate labels are automatically disambiguated by appending the value in parentheses.',
              multi: false,
              required: true,
            },
          },
        ],
      ],
    },
    {
      label: 'Behavior',
      expanded: true,
      controlSetRows: [
        [
          {
            name: 'multiSelect',
            config: {
              type: 'CheckboxControl',
              label: 'Allow multiple selections',
              default: true,
              description: 'When enabled, users can select more than one tenant.',
            },
          },
        ],
        [
          {
            name: 'sortAscending',
            config: {
              type: 'CheckboxControl',
              label: 'Sort options A → Z',
              default: true,
              description: 'Sort dropdown options alphabetically by label column.',
            },
          },
        ],
        [
          {
            name: 'placeholder',
            config: {
              type: 'TextControl',
              label: 'Placeholder text',
              default: 'Select...',
              description: 'Text shown when no selection has been made.',
            },
          },
        ],
      ],
    },
  ],
};

export default config;

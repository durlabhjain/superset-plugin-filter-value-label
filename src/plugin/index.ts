/**
 * plugin/index.ts
 *
 * Assembles the plugin and registers it with Superset's ChartPlugin system.
 * This is the entry point Superset loads when it sees filter_value_label
 * as the viz_type.
 */

import { ChartPlugin, ChartMetadata } from '@superset-ui/core';
import buildQuery from './buildQuery';
import controlPanel from './controlPanel';
import transformProps from './transformProps';

export const ValueLabelFilterPlugin = new ChartPlugin({
  metadata: new ChartMetadata({
    name: 'Value/Label Filter',
    description:
      'A filter dropdown that displays one column (e.g. TenantName) ' +
      'while filtering by a different column (e.g. TenantId). ' +
      'Duplicate labels are automatically disambiguated.',
    thumbnail: '',
    tags: ['Filter', 'Multi-select', 'Value', 'Label'],
  }),

  buildQuery,
  transformProps,
  controlPanel,

  loadChart: () =>
    import('../components/SelectWithLabel').then(m => ({ default: m.default })),
});

export default ValueLabelFilterPlugin;

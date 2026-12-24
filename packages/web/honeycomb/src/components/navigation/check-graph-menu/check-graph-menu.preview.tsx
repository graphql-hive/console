import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { checkContracts, checkDefaultGraph } from '../../../fixtures/checks';
import { checkGraphMenuLabels } from '../../../fixtures/labels';
import { CheckGraphMenu } from './check-graph-menu';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Navigation/CheckGraphMenu';

/** The graph picker on a check: the default graph, then its contracts with the failed ones first. */
export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['raised', 'inset'], default: 'raised' },
    contracts: { type: 'boolean', default: true },
  }),
  render: values => {
    const [graph, setGraph] = useState(checkDefaultGraph.id);
    return (
      <div className={foundationsStyles.page}>
        <CheckGraphMenu
          variant={values.variant}
          defaultGraph={checkDefaultGraph}
          contracts={values.contracts ? checkContracts : []}
          value={graph}
          onValueChange={setGraph}
          labels={checkGraphMenuLabels}
        />
      </div>
    );
  },
});

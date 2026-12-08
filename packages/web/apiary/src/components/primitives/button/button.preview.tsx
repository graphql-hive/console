import { createPreview, type NavPath } from 'react-foundry';
import { DemoGrid, DemoGridItem } from '../../utility-components/previews/components';
import { Button } from './button';

export const nav: NavPath = 'Primitives/Button';

export const Examples = createPreview(() => (
  <DemoGrid>
    <DemoGrid>
      <DemoGridItem>
        <Button label="Execute operation" text="OperationName" withLeftIcon="Play" />
      </DemoGridItem>
      <DemoGridItem>
        <Button ghost label="Copy SDL" text="Copy SDL" />
      </DemoGridItem>
      <DemoGridItem>
        <Button ghost label="Copy SDL" text="Copy SDL" state="disabled" />
      </DemoGridItem>
    </DemoGrid>
  </DemoGrid>
));

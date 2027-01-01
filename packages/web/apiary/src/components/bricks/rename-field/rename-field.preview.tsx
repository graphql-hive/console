import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { scope } from '../../../theme/scope';
import { RenameField } from './rename-field';

export const nav: NavPath = 'Bricks/Rename Field';

const Renamed = ({ fill }: { fill?: boolean }) => {
  const [name, setName] = useState('productPage');
  const [at, setAt] = useState(0);
  return (
    <div {...scope} style={{ display: 'flex', width: 320, padding: 8 }}>
      {/* A new field after each finish, since a real one goes away when it is done. */}
      <RenameField
        key={at}
        fill={fill}
        label={`Rename ${name}`}
        value={name}
        onDone={next => {
          if (next) setName(next);
          setAt(count => count + 1);
        }}
      />
    </div>
  );
};

// Enter or leaving the field keeps the name; Escape drops it.
export const Example = createPreview(() => <Renamed />);

// In a list row the field takes the row's width.
export const Fill = createPreview(() => <Renamed fill />);

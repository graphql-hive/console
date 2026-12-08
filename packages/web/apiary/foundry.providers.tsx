import { useLayoutEffect } from 'react';
import type { FoundryProvider } from 'react-foundry';
import '@graphql-hive/design-tokens/tokens.css';
import '@graphql-hive/design-tokens/fonts.css';
import { ApiaryProvider } from './src/state';
import { createApiaryStore } from './src/store';
import { scope } from './src/theme/scope';

// Created outside React because foundry renders ComponentLanding instead of
// Preview when a nav group is selected, which unmounts this provider. A store
// held in state would be discarded on the way through a group header.
const store = createApiaryStore();

export const Provider: FoundryProvider = ({ children, theme }) => {
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <ApiaryProvider store={store}>
      {/* Previews lay components out with plain markup, which needs the reset and type too. */}
      <div {...scope} style={{ display: 'contents' }}>
        {children}
      </div>
    </ApiaryProvider>
  );
};

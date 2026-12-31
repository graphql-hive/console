import { useLayoutEffect } from 'react';
import type { FoundryProvider } from 'react-foundry';
import '@graphql-hive/design-tokens/tokens.css';
import '@graphql-hive/design-tokens/fonts.css';

export const Provider: FoundryProvider = ({ children, theme }) => {
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return <>{children}</>;
};

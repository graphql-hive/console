import { createContext, useContext, useMemo } from 'react';
import { editorActions, type EditorAction } from './format';

// Its own file: a context exported alongside a component breaks Fast Refresh.
export const EditorActionsContext = createContext<readonly EditorAction[]>(editorActions);

/**
 * The actions a Lab editor shows: those that fit it, narrowed by Lab's `editorActions`. Pass a
 * module-level list so the result stays the same between renders.
 */
export const useEditorActions = (fits: readonly EditorAction[]): readonly EditorAction[] => {
  const allowed = useContext(EditorActionsContext);
  return useMemo(() => fits.filter(action => allowed.includes(action)), [fits, allowed]);
};

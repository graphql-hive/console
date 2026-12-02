// Dumps every local variable and the text, effect and paint styles to raw.json. Uses the plugin API
// because the Variables REST API is Enterprise-only: run `JSON.stringify(await pull())` inside the
// Console 2026 file (MwW8L0WcuLCuiDhlU5X0fF) through the Figma MCP server or a plugin console.
async function pull() {
  const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

  const value = v =>
    v && typeof v === 'object' && v.type === 'VARIABLE_ALIAS' ? { alias: v.id } : v;

  const bound = node => {
    const out = {};
    for (const [key, ref] of Object.entries(node.boundVariables ?? {})) {
      out[key] = Array.isArray(ref) ? ref.map(r => r.id) : ref.id;
    }
    return out;
  };

  const collections = (await figma.variables.getLocalVariableCollectionsAsync())
    .map(c => ({
      id: c.id,
      name: c.name,
      defaultModeId: c.defaultModeId,
      modes: c.modes.map(m => ({ id: m.modeId, name: m.name })),
    }))
    .sort(byName);

  const variables = (await figma.variables.getLocalVariablesAsync())
    .map(v => ({
      id: v.id,
      name: v.name,
      type: v.resolvedType,
      collectionId: v.variableCollectionId,
      description: v.description,
      values: Object.fromEntries(
        Object.entries(v.valuesByMode).map(([modeId, raw]) => [modeId, value(raw)]),
      ),
    }))
    .sort(byName);

  const textStyles = (await figma.getLocalTextStylesAsync())
    .map(s => ({
      id: s.id,
      name: s.name,
      description: s.description,
      fontName: s.fontName,
      fontSize: s.fontSize,
      lineHeight: s.lineHeight,
      letterSpacing: s.letterSpacing,
      textCase: s.textCase,
      textDecoration: s.textDecoration,
      bound: bound(s),
    }))
    .sort(byName);

  const effectStyles = (await figma.getLocalEffectStylesAsync())
    .map(s => ({
      id: s.id,
      name: s.name,
      description: s.description,
      effects: s.effects.map(e => ({
        type: e.type,
        visible: e.visible,
        color: e.color,
        offset: e.offset,
        radius: e.radius,
        spread: e.spread,
        bound: bound(e),
      })),
    }))
    .sort(byName);

  const paintStyles = (await figma.getLocalPaintStylesAsync())
    .map(s => ({
      id: s.id,
      name: s.name,
      description: s.description,
      paints: s.paints.map(p => ({
        type: p.type,
        visible: p.visible,
        opacity: p.opacity,
        color: p.color,
        bound: bound(p),
      })),
    }))
    .sort(byName);

  return { collections, variables, textStyles, effectStyles, paintStyles };
}

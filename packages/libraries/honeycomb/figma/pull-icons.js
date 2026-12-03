// Exports every `Icon / <name>` component on Components / Foundations as SVG path data, which
// src/icon/glyphs.ts is written from. Run `JSON.stringify(await pullIcons())` inside the Console
// 2026 file (MwW8L0WcuLCuiDhlU5X0fF) through the Figma MCP server or a plugin console.
async function pullIcons() {
  const page = figma.root.children.find(p => p.name === 'Components / Foundations');
  await page.loadAsync();
  const icons = page
    .findAll(n => n.type === 'COMPONENT' && n.name.startsWith('Icon / '))
    .sort((a, b) => (a.name < b.name ? -1 : 1));

  const glyphs = {};
  for (const icon of icons) {
    const svg = await icon.exportAsync({ format: 'SVG_STRING' });
    const other = [...svg.matchAll(/<([a-zA-Z]+)[\s>]/g)]
      .map(match => match[1])
      .filter(tag => tag !== 'svg' && tag !== 'path');
    if (other.length > 0 || !svg.includes('viewBox="0 0 16 16"')) {
      throw new Error(`${icon.name} is not plain paths on a 16px grid`);
    }
    glyphs[icon.name.slice('Icon / '.length)] = [...svg.matchAll(/<path([^>]*)>/g)].map(match => {
      const d = match[1].match(/ d="([^"]+)"/)[1];
      return {
        d: d.replace(/-?\d*\.\d+/g, n => String(Number(Number(n).toFixed(3)))),
        ...(/fill-rule="evenodd"/.test(match[1]) ? { evenOdd: true } : {}),
      };
    });
  }
  return glyphs;
}

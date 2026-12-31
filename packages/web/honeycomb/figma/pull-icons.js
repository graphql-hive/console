// Feeds icons.svg and icon-names.ts in ../../honeycomb-primitives/src/components/foundations/icon/. How to run it: ../DEVELOPMENT.md, "Icons".
async function pullIcons() {
  const page = figma.root.children.find(p => p.name === 'Components / Foundations');
  await page.loadAsync();
  const icons = page
    .findAll(n => n.type === 'COMPONENT' && n.name.startsWith('Icon / '))
    .sort((a, b) => (a.name < b.name ? -1 : 1));

  const symbols = [];
  for (const icon of icons) {
    const svg = await icon.exportAsync({ format: 'SVG_STRING' });
    const other = [...svg.matchAll(/<([a-zA-Z]+)[\s>]/g)]
      .map(match => match[1])
      .filter(tag => tag !== 'svg' && tag !== 'path');
    if (other.length > 0 || !svg.includes('viewBox="0 0 16 16"')) {
      throw new Error(`${icon.name} is not plain paths on a 16px grid`);
    }
    const paths = [...svg.matchAll(/<path([^>]*)>/g)].map(match => {
      const d = match[1].match(/ d="([^"]+)"/)[1];
      const rounded = d.replace(/-?\d*\.\d+/g, n => String(Number(Number(n).toFixed(3))));
      const evenOdd = /fill-rule="evenodd"/.test(match[1]);
      return `<path${evenOdd ? ' fill-rule="evenodd" clip-rule="evenodd"' : ''} d="${rounded}"/>`;
    });
    const name = icon.name.slice('Icon / '.length);
    symbols.push({
      name,
      symbol: `  <symbol id="${name}" viewBox="0 0 16 16">${paths.join('')}</symbol>`,
    });
  }
  return {
    names: symbols.map(entry => entry.name),
    symbols: symbols.map(entry => entry.symbol).join('\n'),
  };
}

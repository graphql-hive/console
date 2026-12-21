// Referenced here, not left to tsconfig "include": other services type-check this file through
// @hive/workflows/tasks/* imports and would not see the declarations otherwise.
/// <reference path="./mjml-modules.d.ts" />
/// <reference path="./mjml-core-augment.d.ts" />
import * as mjmlCore from 'mjml-core';
import mjmlPresetCore from 'mjml-preset-core';
import { assignDependencies, dependencies } from 'mjml-validator';
import { mjml, type MJMLValue } from './mjml.js';

// What the `mjml` package does, without its CLI (mjml-cli and its dependencies): register the
// standard <mj-*> components and their validation rules with mjml-core.
mjmlCore.assignComponents(mjmlCore.components, mjmlPresetCore.components);
assignDependencies(dependencies, mjmlPresetCore.dependencies);

// mjml-core is CommonJS with `exports.default`: Node's ESM loader hands out the whole exports object
// as the default import, while bundlers and type definitions unwrap it.
const mjml2html = ((mjmlCore.default as unknown as { default?: typeof mjmlCore.default }).default ??
  mjmlCore.default) as typeof mjmlCore.default;

export { mjml };

export function paragraph(content: string | MJMLValue) {
  return mjml`
    <mj-text padding-bottom="10px" line-height="1.6" font-size="16px">
      ${content}
    </mj-text>
  `;
}

export function button(input: { url: string; text: string }) {
  return mjml`
    <mj-button align="left" href="${input.url}" font-size="16px" border-radius="3px" color="#fff" background-color="#245850">
      ${input.text}
    </mj-button>
  `;
}

export async function email(input: { title: string | MJMLValue; body: MJMLValue }) {
  const body = mjml`
    <mjml>
      <mj-body>
        <mj-section background-color="#e6eded">
          <mj-column>
            <mj-text color="#245850" font-size="28px" font-weight="300">
              Hive Console
            </mj-text>
          </mj-column>
        </mj-section>

        <mj-section>
          <mj-column>
            <mj-text color="#245850" font-size="24px" font-weight="300" padding-bottom="20px">
              ${input.title}
            </mj-text>
            ${input.body}
          </mj-column>
        </mj-section>
        <mj-section>
          <mj-column>
            <mj-divider border-width="1px" border-color="#eeeeee"></mj-divider>
            <mj-text align="center" padding-bottom="20px" line-height="1.6" font-size="14px" color="#888888">
    © ${mjml.raw(String(new Date().getFullYear()))} Hive. All rights reserved.
              </mj-text>
          </mj-column>
        </mj-section>
      </mj-body>
    </mjml>
  `.content;

  // `minify` and `beautify` throw: their dependencies are removed from the install (see patches/README.md).
  const rendered = await mjml2html(body);

  if (rendered.errors.length > 0) {
    throw new Error(rendered.errors.map(e => e.formattedMessage).join('\n'));
  }

  return rendered.html;
}

import JSDOMEnvironment from '@jest/environment-jsdom-abstract';
import * as jsdom from 'jsdom';
import { compile } from 'tailwindcss';

// next/jest replaces stylesheet imports with empty modules. Accessible names
// depend on the computed display of flex items and absolutely positioned
// screen-reader text. Use the project's actual rules, once per Jest worker.
const layout = compile('@tailwind utilities;').then((compiler) =>
  compiler.build(['sr-only', 'flex', 'inline-flex']),
);

// Jest 30's bundled environment requires jsdom 26 and whatwg-encoding.
// Use the supported adapter with a jsdom version compatible with all project runtimes.
export default class BrowserEnvironment extends JSDOMEnvironment {
  constructor(config, context) {
    super(config, context, jsdom);
  }

  async setup() {
    await super.setup();
    const { document } = this.global;
    const style = document.createElement('style');
    style.textContent = await layout;
    document.head.append(style);
  }
}

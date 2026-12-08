// @port js:TestSuite/scripts/EmulationCode.js
/**
 * ADL's TestSuite/scripts/EmulationCode.js, translated (docs/design/page-host.md D2); see BrowserDetect.ts for
 * how a page script's window and top level are translated. Proven equal to the original in
 * test/page-scripts.test.ts.
 *
 * The file is one top-level statement: when the page's first node has no insertAdjacentHTML (a browser other
 * than Internet Explorer), it puts IE's insertAdjacentElement, insertAdjacentHTML, insertAdjacentText and
 * scrollIntoView on HTMLElement.prototype. They are methods of the element they are called on (`this`), so they
 * are function expressions here as there. The original's faults are kept: insertAdjacentElement matches
 * 'BeforeEnd' where IE's name is 'beforeEnd', so 'beforeEnd' does nothing; and today's browsers have their own
 * scrollIntoView, which this one replaces.
 */

/** A node, as these methods use it. */
export interface EmulatedNode {
  parentNode: EmulatedNode;
  firstChild: EmulatedNode | null;
  nextSibling: EmulatedNode | null;
  offsetLeft: number;
  offsetTop: number;
  offsetParent: EmulatedNode | null;
  ownerDocument: { createRange(): { setStartBefore(node: EmulatedNode): void; createContextualFragment(html: string): EmulatedNode } };
  insertBefore(node: EmulatedNode, before: EmulatedNode | null): unknown;
  appendChild(node: EmulatedNode): unknown;
  insertAdjacentElement(where: string, node: EmulatedNode): void;
}

/** The window names EmulationCode.js reads and writes. */
export interface EmulationWindow {
  document: { childNodes?: ArrayLike<{ insertAdjacentHTML?: unknown }>; createTextNode(text: string): EmulatedNode };
  HTMLElement: { prototype: Record<string, unknown> };
  window: { scrollTo(x: number, y: number): void };
}

// @port js:TestSuite/scripts/EmulationCode.js#toplevel#0
export function install(g: EmulationWindow): void {
  //Checks if the browser needs the emulation code
  if (g.document.childNodes && !g.document.childNodes[0].insertAdjacentHTML) {
    g.HTMLElement.prototype.insertAdjacentElement = function (this: EmulatedNode, where: string, parsedNode: EmulatedNode): void {
      switch (where) {
        case "beforeBegin":
          this.parentNode.insertBefore(parsedNode, this);
          break;
        case "afterBegin":
          this.insertBefore(parsedNode, this.firstChild);
          break;
        case "BeforeEnd":
          this.appendChild(parsedNode);
          break;
        case "afterEnd":
          if (this.nextSibling) {
            this.parentNode.insertBefore(parsedNode, this.nextSibling);
          } else {
            this.parentNode.appendChild(parsedNode);
          }
          break;
      }
    };

    g.HTMLElement.prototype.insertAdjacentHTML = function (this: EmulatedNode, where: string, htmlStr: string): void {
      const r = this.ownerDocument.createRange();
      r.setStartBefore(this);
      const parsedHTML = r.createContextualFragment(htmlStr);
      this.insertAdjacentElement(where, parsedHTML);
    };

    g.HTMLElement.prototype.insertAdjacentText = function (this: EmulatedNode, where: string, txtStr: string): void {
      const parsedText = g.document.createTextNode(txtStr);
      this.insertAdjacentElement(where, parsedText);
    };

    g.HTMLElement.prototype.scrollIntoView = function (this: EmulatedNode): void {
      const coords = { x: 0, y: 0 };
      let el: EmulatedNode | null = this;
      do {
        coords.x += el.offsetLeft;
        coords.y += el.offsetTop;
      } while ((el = el.offsetParent));

      g.window.scrollTo(coords.x, coords.y);
    };
  }
}

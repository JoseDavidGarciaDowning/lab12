import styles from "./warning-badge.css" with { type: "css" };

class WarningBadge extends HTMLElement {
  static get observedAttributes() {
    return ["pulsing"];
  }

  #pulsing = false;

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.adoptedStyleSheets.push(styles);
  }

  connectedCallback() {
    this.#pulsing = this.hasAttribute("pulsing");
    this.#render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === "pulsing") this.#pulsing = newValue !== null;
    // :host([pulsing]) en el CSS maneja el visual — no hace falta re-render
  }

  get pulsing() { return this.#pulsing; }
  set pulsing(value) {
    if (value) this.setAttribute("pulsing", "");
    else this.removeAttribute("pulsing");
  }

  #render() {
    this.shadowRoot.setHTMLUnsafe(/* html */`
      <div part="container" class="container">
        <slot></slot>
      </div>
    `);
  }
}

customElements.define("warning-badge", WarningBadge);

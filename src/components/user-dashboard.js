import styles from "./user-dashboard.css" with { type: "css" };

class UserDashboard extends HTMLElement {
  #controller = new AbortController();

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.adoptedStyleSheets.push(styles);
  }

  connectedCallback() {
    this.shadowRoot.setHTMLUnsafe(/* html */`
      <div part="container" class="grid">
        <div class="area-card"><slot name="card"></slot></div>
        <div class="area-weather"><slot name="weather"></slot></div>
        <div class="area-badge"><slot name="badge"></slot></div>
      </div>
    `);

    this.addEventListener("user-card:greet", (e) => {
      const badge = this.querySelector("warning-badge");
      if (!badge) return;

      badge.textContent = `¡Hola, ${e.detail.name}!`;

      if (badge.hasAttribute("pulsing")) {
        badge.removeAttribute("pulsing");
      } else {
        badge.setAttribute("pulsing", "");
      }
    }, { signal: this.#controller.signal });
  }

  disconnectedCallback() {
    this.#controller.abort();
  }
}

customElements.define("user-dashboard", UserDashboard);

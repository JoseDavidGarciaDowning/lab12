import styles from "./user-card.css" with { type: "css" };

const DEFAULTS = {
  name: "Usuario",
  role: "Invitado",
  avatar: "",
};

class UserCard extends HTMLElement {
  static get observedAttributes() {
    return ["name", "role", "avatar"];
  }

  #name = DEFAULTS.name;
  #role = DEFAULTS.role;
  #avatar = DEFAULTS.avatar;

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.adoptedStyleSheets.push(styles);
  }

  connectedCallback() {
    this.#name = this.getAttribute("name") ?? DEFAULTS.name;
    this.#role = this.getAttribute("role") ?? DEFAULTS.role;
    this.#avatar = this.getAttribute("avatar") ?? DEFAULTS.avatar;
    this.#render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === "name")   this.#name   = newValue ?? DEFAULTS.name;
    if (name === "role")   this.#role   = newValue ?? DEFAULTS.role;
    if (name === "avatar") this.#avatar = newValue ?? DEFAULTS.avatar;
    this.#render();
  }

  get name() { return this.#name; }
  set name(value) { this.setAttribute("name", value); }

  get role() { return this.#role; }
  set role(value) { this.setAttribute("role", value); }

  #handleGreet() {
    this.dispatchEvent(new CustomEvent("user-card:greet", {
      bubbles: true,
      composed: true,
      detail: { name: this.#name },
    }));
  }

  #render() {
    const src = this.#avatar ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(this.#name)}&background=4f46e5&color=fff&size=128`;

    this.shadowRoot.setHTMLUnsafe(/* html */`
      <div part="container" class="card">
        <img part="avatar" src="${src}" alt="Avatar de ${this.#name}">
        <div class="info">
          <h1 part="name">${this.#name}</h1>
          <p part="role">${this.#role}</p>
          <button part="action">Saludar</button>
        </div>
      </div>
    `);

    this.shadowRoot.querySelector("button")
      .addEventListener("click", () => this.#handleGreet());
  }
}

customElements.define("user-card", UserCard);

beforeAll(async () => {
  // Importar también los componentes hijos porque el dashboard interactúa con
  // ellos (warning-badge, user-card). Sin esto, querySelector('warning-badge')
  // devuelve un HTMLElement genérico y el flow real no se ejerce.
  await import("../src/components/user-dashboard.js");
  await import("../src/components/user-card.js");
  await import("../src/components/warning-badge.js");
  // weather-time hace fetch en connectedCallback — lo mockeamos defensivamente
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(Object.assign(new Error("noop"), { name: "AbortError" }))),
  );
  await import("../src/components/weather-time.js");
});

const mountDashboard = ({ pulsing = true } = {}) => {
  document.body.innerHTML = `
    <user-dashboard>
      <user-card slot="card" name="Alonso" role="Profesor"></user-card>
      <weather-time slot="weather"></weather-time>
      <warning-badge slot="badge"${pulsing ? " pulsing" : ""}>Sesión por expirar</warning-badge>
    </user-dashboard>
  `;
  return document.querySelector("user-dashboard");
};

const greetFrom = (userCard) => {
  const btn = userCard.shadowRoot.querySelector('[part="action"]');
  btn.click();
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("user-dashboard", () => {
  describe("registro", () => {
    it("queda registrado como custom element", () => {
      expect(customElements.get("user-dashboard")).toBeDefined();
    });
  });

  describe("render", () => {
    it("crea shadow root abierto", () => {
      const dash = mountDashboard();
      expect(dash.shadowRoot).not.toBeNull();
      expect(dash.shadowRoot.mode).toBe("open");
    });

    it("renderiza un container con grid y tres áreas de slot", () => {
      const dash = mountDashboard();
      expect(dash.shadowRoot.querySelector('[part="container"]')).not.toBeNull();
      expect(dash.shadowRoot.querySelector(".area-card")).not.toBeNull();
      expect(dash.shadowRoot.querySelector(".area-weather")).not.toBeNull();
      expect(dash.shadowRoot.querySelector(".area-badge")).not.toBeNull();
    });

    it("declara los tres named slots: card, weather, badge", () => {
      const dash = mountDashboard();
      const slots = dash.shadowRoot.querySelectorAll("slot");
      const names = Array.from(slots).map((s) => s.getAttribute("name"));
      expect(names).toEqual(["card", "weather", "badge"]);
    });

    it("adopta la stylesheet del componente", () => {
      const dash = mountDashboard();
      expect(dash.shadowRoot.adoptedStyleSheets.length).toBeGreaterThan(0);
    });
  });

  describe("interacción con user-card:greet", () => {
    it("reacciona al evento bubbling desde user-card y actualiza el texto del badge", () => {
      const dash = mountDashboard();
      const card = dash.querySelector("user-card");
      const badge = dash.querySelector("warning-badge");

      greetFrom(card);

      expect(badge.textContent).toBe("¡Hola, Alonso!");
    });

    it("incluye el name actual del user-card (no el original) en el saludo", () => {
      const dash = mountDashboard();
      const card = dash.querySelector("user-card");
      const badge = dash.querySelector("warning-badge");

      card.name = "María";
      greetFrom(card);

      expect(badge.textContent).toBe("¡Hola, María!");
    });

    it("desactiva pulsing si el badge ya lo tenía activo", () => {
      const dash = mountDashboard({ pulsing: true });
      const card = dash.querySelector("user-card");
      const badge = dash.querySelector("warning-badge");

      expect(badge.hasAttribute("pulsing")).toBe(true);
      greetFrom(card);

      expect(badge.hasAttribute("pulsing")).toBe(false);
    });

    it("activa pulsing si el badge no lo tenía", () => {
      const dash = mountDashboard({ pulsing: false });
      const card = dash.querySelector("user-card");
      const badge = dash.querySelector("warning-badge");

      expect(badge.hasAttribute("pulsing")).toBe(false);
      greetFrom(card);

      expect(badge.hasAttribute("pulsing")).toBe(true);
    });

    it("hace toggle de pulsing en clicks consecutivos", () => {
      const dash = mountDashboard({ pulsing: false });
      const card = dash.querySelector("user-card");
      const badge = dash.querySelector("warning-badge");

      greetFrom(card);
      expect(badge.hasAttribute("pulsing")).toBe(true);

      greetFrom(card);
      expect(badge.hasAttribute("pulsing")).toBe(false);

      greetFrom(card);
      expect(badge.hasAttribute("pulsing")).toBe(true);
    });

    it("no rompe cuando no hay warning-badge proyectado", () => {
      document.body.innerHTML = `
        <user-dashboard>
          <user-card slot="card" name="Solo"></user-card>
        </user-dashboard>
      `;
      const card = document.querySelector("user-card");

      expect(() => greetFrom(card)).not.toThrow();
    });
  });

  describe("ciclo de vida y cancelación", () => {
    it("deja de escuchar user-card:greet tras disconnect", () => {
      const dash = mountDashboard({ pulsing: false });
      const card = dash.querySelector("user-card");
      const badge = dash.querySelector("warning-badge");

      // Snapshot del estado inicial del badge
      const initialText = badge.textContent;
      const initialPulsing = badge.hasAttribute("pulsing");

      dash.remove();

      // Tras disconnect, el AbortController canceló el listener.
      // El evento puede seguir disparándose pero ya no muta el badge.
      greetFrom(card);

      expect(badge.textContent).toBe(initialText);
      expect(badge.hasAttribute("pulsing")).toBe(initialPulsing);
    });
  });
});

beforeAll(async () => {
  await import("../src/components/weather-time.js");
});

const mount = () => {
  const el = document.createElement("weather-time");
  document.body.appendChild(el);
  return el;
};

const $ = (el, sel) => el.shadowRoot.querySelector(sel);

// Espera el ciclo completo del componente: fetch real + setTimeout(1000) + render.
// Como esperamos a la API real, damos un margen generoso (fetch puede tardar).
const waitForUpdate = () => new Promise((resolve) => setTimeout(resolve, 2500));

afterEach(async () => {
  // Desmontar componentes vivos → disconnectedCallback aborta los fetches.
  document.body.innerHTML = "";
  // Esperamos a que happy-dom drene tareas async (fetches abortados, etc.)
  // antes del teardown. Evita ruido de DOMException [AbortError] en stderr.
  await window.happyDOM?.waitUntilComplete();
  vi.restoreAllMocks();
});

describe("weather-time", () => {
  describe("registro y render inicial", () => {
    it("queda registrado como custom element", () => {
      expect(customElements.get("weather-time")).toBeDefined();
    });

    it("crea shadow root abierto", () => {
      const el = mount();
      expect(el.shadowRoot).not.toBeNull();
      expect(el.shadowRoot.mode).toBe("open");
    });

    it("renderiza estructura inicial con city='Liberia' y temperatura placeholder", () => {
      const el = mount();

      expect($(el, '[part="city"]').textContent).toBe("Liberia");
      expect($(el, '[part="temperature"]').textContent).toBe("···");
      expect($(el, '[part="condition"]').textContent).toBe("");
    });

    it("adopta la stylesheet del componente", () => {
      const el = mount();
      expect(el.shadowRoot.adoptedStyleSheets.length).toBeGreaterThan(0);
    });
  });

  describe("fetch del clima (API real)", () => {
    it("llama al endpoint correcto de goweather.xyz", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      mount();
      // Esperamos un microtask para que connectedCallback dispare el fetch
      await Promise.resolve();

      expect(fetchSpy).toHaveBeenCalledOnce();
      const url = fetchSpy.mock.calls[0][0];
      expect(url).toBe(
        "https://goweather.xyz/v2/weather/liberia+guanacaste",
      );
    });

    it("pasa el AbortSignal al fetch", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      mount();
      await Promise.resolve();

      const options = fetchSpy.mock.calls[0][1];
      expect(options).toHaveProperty("signal");
      expect(options.signal).toBeInstanceOf(AbortSignal);
    });

    it(
      "actualiza temperature y condition con la respuesta real",
      async () => {
        const el = mount();
        await waitForUpdate();

        // La API real devuelve valores variables, pero el DOM DEBE haberse
        // actualizado: ya no debería mostrar el placeholder inicial.
        const temp = $(el, '[part="temperature"]').textContent;
        const cond = $(el, '[part="condition"]').textContent;

        // Al menos uno de los dos debe traer contenido real desde la API.
        // (algunos endpoints pueden devolver string vacío en condition)
        expect(temp).not.toBe("···");
      },
      10_000, // timeout extendido por la latencia de la API real
    );
  });

  describe("ciclo de vida y cancelación", () => {
    it("aborta el fetch cuando se desmonta el componente", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      const el = mount();
      await Promise.resolve();

      const signal = fetchSpy.mock.calls[0][1].signal;
      expect(signal.aborted).toBe(false);

      el.remove();

      expect(signal.aborted).toBe(true);
    });
  });
});

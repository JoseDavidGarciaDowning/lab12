import styles from "./weather-time.css" with { type: "css" };

const L = "liberia+guanacaste";
const API_URL = `https://goweather.xyz/v2/weather/${L}`;

class WeatherTime extends HTMLElement {
  #data = {};
  #controller = new AbortController();

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.adoptedStyleSheets.push(styles);
  }

  connectedCallback() {
    this.#render();
    this.#fetchWeather();
  }

  disconnectedCallback() {
    this.#controller.abort();
  }

  get #temperature() {
    return this.#data?.temperature;
  }
  get #description() {
    return this.#data?.description;
  }

  async #fetchWeather() {
    try {
      const response = await fetch(API_URL, {
        signal: this.#controller.signal,
      });
      await new Promise((resolve) => setTimeout(resolve, 1000));

      this.#data = await response.json();
      this.#update();
    } catch (e) {
      if (e.name !== "AbortError") console.error("WeatherTime:", e);
    }
  }

  #render() {
    this.shadowRoot.setHTMLUnsafe(/* html */ `
      <div part="container" class="container">
        <span part="city" class="city">Liberia</span>
        <span part="temperature" class="temperature">···</span>
        <span part="condition" class="condition"></span>
      </div>
    `);
  }

  #update() {
    const tempEl = this.shadowRoot.querySelector(".temperature");
    const condEl = this.shadowRoot.querySelector(".condition");
    if (tempEl) tempEl.textContent = this.#temperature ?? "···";
    if (condEl) condEl.textContent = this.#description ?? "";
  }
}

customElements.define("weather-time", WeatherTime);

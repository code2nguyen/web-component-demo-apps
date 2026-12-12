/** @param {string} path @param {unknown} [body] @param {AbortSignal} [signal] */
export async function api(path, body, signal) {
  const res = await fetch("/api/" + path, {
    signal,
    ...(body
      ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== "login")
      window.dispatchEvent(new Event("expired"));
    throw Object.assign(
      Error(result.message || "Unable to load. Please retry."),
      { status: res.status },
    );
  }
  return result;
}
/** @param {number|string} id */
export const accession = (id) => "F-" + String(id).padStart(6, "0");
export const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format;
/** @param {number} id */
export const lender = (id) =>
  "L-" +
  String(id).padStart(3, "0") +
  " · " +
  ["Musée Nord", "Musee Nord", "Centro", "Kunsthalle", "Atelier", "Collection"][
    id % 6
  ];
export function go(params = {}, replace = false) {
  const url = new URL("/", location.origin);
  for (const [key, value] of Object.entries(params))
    if (value) url.searchParams.set(key, value);
  history[replace ? "replaceState" : "pushState"]({}, "", url);
  window.dispatchEvent(new Event("folio"));
}

// The inner c2-button is a native keyboard-operable button. Listen once
// for its composed click, including keyboard and assistive activation.
/** @param {HTMLElement} node @param {()=>unknown} handler */
export function activate(node, handler) {
  const click = () => handler();
  node.addEventListener("click", click);
  return {
    /** @param {()=>unknown} next */
    update(next) {
      handler = next;
    },
    destroy() {
      node.removeEventListener("click", click);
    },
  };
}

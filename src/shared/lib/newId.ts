/** `crypto.randomUUID` manca nelle pagine senza https, per esempio provando l'app dal telefono in casa. */
export const newId = (): string =>
  crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");

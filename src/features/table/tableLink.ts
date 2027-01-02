export const TABLE_PARAM = "tavolo";

/** In sviluppo `localhost` non si apre dal telefono: VITE_PUBLIC_URL indica l'indirizzo del computer. */
const origin = import.meta.env.VITE_PUBLIC_URL || window.location.origin;

export const tableLink = (code = "") => `${origin}${import.meta.env.BASE_URL}?${TABLE_PARAM}${code && `=${code}`}`;

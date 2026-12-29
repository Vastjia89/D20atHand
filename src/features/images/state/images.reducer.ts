/** Immagini dell'utente (data URL) per scheda: "monsters/goblin", "roster/<id>"... */
export type ImagesState = Record<string, string>;

export type ImagesAction = { type: "IMAGES_SET"; payload: { key: string; image: string | null } };

export const initialImagesState: ImagesState = {};

export function imagesReducer(state: ImagesState = initialImagesState, action: ImagesAction): ImagesState {
  if (action.type !== "IMAGES_SET") return state;
  const next = { ...state };
  if (action.payload.image) next[action.payload.key] = action.payload.image;
  else delete next[action.payload.key];
  return next;
}

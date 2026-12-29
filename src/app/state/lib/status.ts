export type AppStatus = "idle" | "loading" | "error" | "success";

export interface AsyncFeatureState {
  status: AppStatus;
  error?: string | null;
}

export const initialAsyncState: AsyncFeatureState = {
  status: "idle",
  error: null,
};

export interface CreateLinkState {
  status: "idle" | "success" | "error";
  message: string;
}

export const initialCreateLinkState: CreateLinkState = {
  status: "idle",
  message: "",
};

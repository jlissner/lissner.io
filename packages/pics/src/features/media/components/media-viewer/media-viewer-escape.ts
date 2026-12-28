export type ViewerEscapeAction =
  | "videoTagging"
  | "fullscreen"
  | "assign"
  | "reassign"
  | "close";

export function resolveViewerEscape(state: {
  videoTaggingOpen: boolean;
  fullscreen: boolean;
  assigningFace: unknown;
  reassigningFace: unknown;
}): ViewerEscapeAction {
  if (state.videoTaggingOpen) return "videoTagging";
  if (state.fullscreen) return "fullscreen";
  if (state.assigningFace) return "assign";
  if (state.reassigningFace) return "reassign";
  return "close";
}

import type { QueryClient } from "@tanstack/react-query";
import {
  galleryPagesRootKey,
  galleryTimelineRootKey,
} from "./gallery-query-keys";

/** Drop cached gallery pages and day counts after a mutation that changes the library. */
export function invalidateGalleryQueries(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: galleryTimelineRootKey() });
  void queryClient.invalidateQueries({ queryKey: galleryPagesRootKey() });
}

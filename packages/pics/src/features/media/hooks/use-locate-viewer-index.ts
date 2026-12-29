import { useEffect } from "react";
import type { TimelineDayCount } from "@lissner/shared";
import { getGalleryPage } from "../api";
import { GALLERY_PAGE_SIZE } from "./use-gallery-pages";
import {
  dayIndexRange,
  galleryDayKey,
  itemSortInstant,
  pageIndicesForIndexRange,
} from "../lib/gallery-locate";
import type { GalleryScope } from "../lib/gallery-scope";
import type { MediaItem } from "../components/media-viewer/media-utils";

function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

async function findIndexInPages(
  scope: GalleryScope,
  mediaId: string,
  pageIndices: number[],
): Promise<number | null> {
  const search = async (remaining: number[]): Promise<number | null> => {
    const [pageIndex, ...rest] = remaining;
    if (pageIndex == null) return null;
    const page = await getGalleryPage(
      scope,
      pageIndex * GALLERY_PAGE_SIZE,
      GALLERY_PAGE_SIZE,
    );
    const offset = page.items.findIndex((item) => item.id === mediaId);
    return offset >= 0 ? pageIndex * GALLERY_PAGE_SIZE + offset : search(rest);
  };
  return search(pageIndices);
}

interface UseLocateViewerIndexArgs {
  item: MediaItem | null;
  index: number | null;
  scope: GalleryScope;
  days: TimelineDayCount[];
  sortBy: "uploaded" | "taken";
  onPlace: (index: number) => void;
  onScrollToIndex: (index: number) => void;
}

/** Deep links open an item before its gallery page is loaded; find and pin that index. */
export function useLocateViewerIndex({
  item,
  index,
  scope,
  days,
  sortBy,
  onPlace,
  onScrollToIndex,
}: UseLocateViewerIndexArgs): void {
  useEffect(() => {
    if (item == null || index != null || days.length === 0) return;
    const cancelled = { value: false };
    const dayKey = galleryDayKey(
      itemSortInstant(item, sortBy),
      browserTimeZone(),
    );
    const range = dayIndexRange(days, dayKey);
    const pages =
      range == null
        ? pageIndicesForIndexRange(
            0,
            days.reduce((n, day) => n + day.count, 0),
            GALLERY_PAGE_SIZE,
          )
        : pageIndicesForIndexRange(range.start, range.count, GALLERY_PAGE_SIZE);

    void findIndexInPages(scope, item.id, pages).then((found) => {
      if (cancelled.value || found == null) return;
      onPlace(found);
      onScrollToIndex(found);
    });

    return () => {
      cancelled.value = true;
    };
  }, [item, index, scope, days, sortBy, onPlace, onScrollToIndex]);
}

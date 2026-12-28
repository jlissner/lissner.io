import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { apiFetch } from "@/api";
import { getMediaDetails, listMediaFaces } from "../api";
import { listPeople } from "@/features/people/api";
import { peopleQueryKey } from "@/features/people/lib/people-query-key";
import {
  facesFromResponse,
  mediaContentQueryKey,
  mediaDetailsQueryKey,
  mediaFacesQueryKey,
} from "../lib/media-viewer-queries";

async function fetchMediaTextContent(mediaId: string): Promise<string> {
  const res = await apiFetch(`/media/${mediaId}/content`);
  if (!res.ok) throw new Error("Failed to load");
  return res.text();
}

async function invalidateMediaViewerItem(
  queryClient: QueryClient,
  mediaId: string,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: mediaDetailsQueryKey(mediaId) }),
    queryClient.invalidateQueries({ queryKey: mediaFacesQueryKey(mediaId) }),
  ]);
}

export function useMediaDetailsQuery(mediaId: string) {
  return useQuery({
    queryKey: mediaDetailsQueryKey(mediaId),
    queryFn: () => getMediaDetails(mediaId),
  });
}

export function useMediaFacesQuery(mediaId: string, enabled: boolean) {
  return useQuery({
    queryKey: mediaFacesQueryKey(mediaId),
    queryFn: async () =>
      facesFromResponse(await listMediaFaces(mediaId, { redetect: true })),
    enabled,
    staleTime: 0,
  });
}

export function useTaggingPeopleQuery(enabled: boolean) {
  return useQuery({
    queryKey: peopleQueryKey,
    queryFn: listPeople,
    enabled,
    staleTime: 60_000,
  });
}

export function useMediaTextContentQuery(mediaId: string, enabled: boolean) {
  return useQuery({
    queryKey: mediaContentQueryKey(mediaId),
    queryFn: () => fetchMediaTextContent(mediaId),
    enabled,
  });
}

export function useInvalidateMediaViewerItem(): (
  mediaId: string,
) => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(
    (mediaId: string) => invalidateMediaViewerItem(queryClient, mediaId),
    [queryClient],
  );
}

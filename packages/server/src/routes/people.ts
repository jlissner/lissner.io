import { Router } from "express";
import { sendApiError } from "../lib/api-error.js";
import { asyncHandler } from "../middleware/async-handler.js";
import {
  createPersonBodySchema,
  faceMatchJobIdParamsSchema,
  mergePersonBodySchema,
  personIdParamsSchema,
  personMediaQuerySchema,
  updatePersonBodySchema,
} from "../validation/people-schemas.js";
import {
  createPersonNamed,
  deletePersonById,
  getPersonMediaPreview,
  listPeopleSummary,
  mergePeople,
  renamePerson,
} from "../services/people-service.js";
import {
  getFaceMatchJobState,
  getFaceMatchResult,
} from "../faces/match-job-store.js";
import { getMergeSuggestionsForPerson } from "../services/person-merge-suggestions.js";
import { startFaceMatchBatchJob } from "../services/person-face-match-job-service.js";

export const peopleRouter = Router();

peopleRouter.post(
  "/match-faces",
  asyncHandler(async (_req, res) => {
    const result = startFaceMatchBatchJob();
    if (!result.ok) {
      sendApiError(res, 500, "Could not start face match", "internal_error");
      return;
    }
    res.status(202).json({
      jobId: result.jobId,
      started: result.started,
      joined: result.joined,
    });
  }),
);

peopleRouter.get(
  "/match-faces/result/:jobId",
  asyncHandler(async (req, res) => {
    const { jobId } = faceMatchJobIdParamsSchema.parse(req.params);
    const stored = getFaceMatchResult(jobId);
    if (stored != null) {
      res.json(stored);
      return;
    }
    const state = getFaceMatchJobState();
    if (state.inProgress && state.jobId === jobId) {
      sendApiError(
        res,
        425,
        "Face match still running",
        "face_match_not_ready",
        { jobId },
      );
      return;
    }
    sendApiError(
      res,
      404,
      "Face match result not found",
      "face_match_not_found",
    );
  }),
);

peopleRouter.get(
  "/:id/merge-suggestions",
  asyncHandler(async (req, res) => {
    const { id } = personIdParamsSchema.parse(req.params);
    const suggestions = await getMergeSuggestionsForPerson(id);
    res.json({ suggestions });
  }),
);

peopleRouter.get("/:id/media", async (req, res) => {
  const { id } = personIdParamsSchema.parse(req.params);
  const q = personMediaQuerySchema.parse(req.query);
  const limit = q.limit ?? 50;
  const offset = q.offset ?? 0;
  res.json(await getPersonMediaPreview(id, limit, offset));
});

peopleRouter.get("/", async (_req, res) => {
  res.json(await listPeopleSummary());
});

peopleRouter.post("/", async (req, res) => {
  const body = createPersonBodySchema.parse(req.body);
  const created = await createPersonNamed(body.name);
  res.status(201).json(created);
});

peopleRouter.delete("/:id", async (req, res) => {
  const { id } = personIdParamsSchema.parse(req.params);
  const result = await deletePersonById(id);
  if (!result.ok) {
    if (result.reason === "linked_to_user") {
      sendApiError(
        res,
        409,
        "Cannot delete a person linked to a user account",
        "person_linked_to_user",
      );
      return;
    }
    sendApiError(res, 404, "Person not found", "person_not_found");
    return;
  }
  res.json({ deleted: id });
});

peopleRouter.post("/:id/merge", async (req, res) => {
  const { id: mergeFromId } = personIdParamsSchema.parse(req.params);
  const body = mergePersonBodySchema.parse(req.body);
  const result = await mergePeople(mergeFromId, body.mergeInto);
  if (result.ok) {
    res.json({ merged: result.merged, into: result.into });
    return;
  }
  if (result.reason === "invalid_ids") {
    sendApiError(
      res,
      400,
      "mergeInto (person ID) required",
      "merge_invalid_ids",
    );
    return;
  }
  if (result.reason === "merge_into_self") {
    sendApiError(
      res,
      400,
      "Cannot merge a person into themselves",
      "merge_into_self",
    );
    return;
  }
  sendApiError(res, 404, "Person not found", "person_not_found");
});

peopleRouter.put("/:id", async (req, res) => {
  const { id } = personIdParamsSchema.parse(req.params);
  const body = updatePersonBodySchema.parse(req.body);
  res.json(await renamePerson(id, body.name));
});

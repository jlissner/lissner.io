import path from "path";
import { readFile, stat } from "fs/promises";
import sharp from "sharp";
import "@tensorflow/tfjs-node";
import { Human } from "@vladmandic/human";
import { createRequire } from "module";
import { logger } from "./logger.js";

const require = createRequire(import.meta.url);
const humanEntry = require.resolve("@vladmandic/human");
const humanPackageDir = path.join(path.dirname(humanEntry), "..");
const modelPath = `file://${path.join(humanPackageDir, "models")}`;

/** BlazeFace and face-mesh scores must both clear this or the box is not a face. */
export const MIN_FACE_DETECT_CONFIDENCE = 0.5;

const human = new Human({
  backend: "tensorflow",
  modelBasePath: modelPath,
  gesture: { enabled: false },
  body: { enabled: false },
  hand: { enabled: false },
  object: { enabled: false },
  face: {
    enabled: true,
    detector: {
      rotation: true,
      return: true,
      maxDetected: 20,
      minConfidence: MIN_FACE_DETECT_CONFIDENCE,
    },
    mesh: { enabled: true, keepInvalid: false },
    iris: { enabled: false },
    emotion: { enabled: false },
    description: { enabled: true },
  },
});

/** Clustering / incremental upload match floor (ADR 0005). */
export const FACE_SIMILARITY_THRESHOLD = 0.5;

export function faceDescriptorSimilarity(a: number[], b: number[]): number {
  return human.match.similarity(a, b);
}

/** Human `FaceResult.score` is an overall 0–1 style quality; we persist it for auto-tag confidence. */
function clamp01(n: number): number {
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

export function isAcceptableFaceScore(
  score: number | null | undefined,
): score is number {
  return (
    typeof score === "number" &&
    Number.isFinite(score) &&
    score >= MIN_FACE_DETECT_CONFIDENCE
  );
}

function detectorConfidence(score: number | undefined): number {
  if (!isAcceptableFaceScore(score)) return 0;
  return clamp01(score);
}

export function autoTagConfidence(
  detectorScore: number | null | undefined,
  matchSimilarity = 1,
): number {
  return matchSimilarity * detectorConfidence(detectorScore ?? undefined);
}

/**
 * Human + tfjs-node are not safe for concurrent `detect()` on the same singleton; parallel
 * uploads (or overlap with bulk indexing) can yield "squeeze ... got null". Run detection
 * strictly one-at-a-time.
 */
const faceDetectChain = {
  tail: Promise.resolve() as Promise<unknown>,
};

const MIN_IMAGE_BYTES = 24;
const MAX_FACE_DETECT_IMAGE_BYTES = 40 * 1024 * 1024;
/** Cap decode size for detector throughput; rotation stays on for EXIF-oriented shots. */
const FACE_DETECT_MAX_EDGE = 1280;

export interface FaceInImage {
  imageId: string;
  descriptor: number[];
  box?: { x: number; y: number; width: number; height: number };
  /** From Human `FaceResult.score` when present; drives stored auto-tag confidence. */
  detectorScore?: number | null;
}

type HumanInstance = InstanceType<typeof Human>;

type FaceBox = { x: number; y: number; width: number; height: number };

/** Map detector box (detect tensor pixels) to full-file pixel coords for crop/UI. */
export function faceBoxIoU(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): number {
  const ax2 = a.x + a.width;
  const ay2 = a.y + a.height;
  const bx2 = b.x + b.width;
  const by2 = b.y + b.height;
  const ix1 = Math.max(a.x, b.x);
  const iy1 = Math.max(a.y, b.y);
  const ix2 = Math.min(ax2, bx2);
  const iy2 = Math.min(ay2, by2);
  const iw = Math.max(0, ix2 - ix1);
  const ih = Math.max(0, iy2 - iy1);
  const inter = iw * ih;
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  const union = areaA + areaB - inter;
  return union <= 0 ? 0 : inter / union;
}

export function scaleFaceBoxToImage(
  box: FaceBox,
  scaleX: number,
  scaleY: number,
): FaceBox {
  return {
    x: box.x * scaleX,
    y: box.y * scaleY,
    width: box.width * scaleX,
    height: box.height * scaleY,
  };
}

function facesFromDetectResult(
  result: Awaited<ReturnType<HumanInstance["detect"]>>,
  imageId: string,
  scaleX: number,
  scaleY: number,
): FaceInImage[] {
  return result.face.flatMap((f) => {
    const embedding = f.embedding;
    if (!embedding || !isAcceptableFaceScore(f.score)) return [];
    const box = f.box;
    return [
      {
        imageId,
        descriptor: Array.from(embedding),
        box: box
          ? scaleFaceBoxToImage(
              { x: box[0], y: box[1], width: box[2], height: box[3] },
              scaleX,
              scaleY,
            )
          : undefined,
        detectorScore: f.score,
      },
    ];
  });
}

const SUPPORTED_IMAGE_MAGIC = [
  { prefix: [0xff, 0xd8], type: "jpeg" },
  { prefix: [0x89, 0x50, 0x4e, 0x47], type: "png" },
  { prefix: [0x47, 0x49, 0x46], type: "gif" },
  { prefix: [0x42, 0x4d], type: "bmp" },
] as const;

function isWebp(buffer: Buffer): boolean {
  return (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  );
}

function isSupportedImageBuffer(buffer: Buffer): boolean {
  return (
    isWebp(buffer) ||
    SUPPORTED_IMAGE_MAGIC.some(({ prefix }) =>
      prefix.every((byte, i) => buffer[i] === byte),
    )
  );
}

type DecodedForDetect = {
  buffer: Buffer;
  /** multiply detector box coords to reach on-disk image pixel space (pre-EXIF-rotate extract) */
  scaleX: number;
  scaleY: number;
};

async function toDecodedForDetect(buffer: Buffer): Promise<DecodedForDetect> {
  const pipeline = isWebp(buffer)
    ? sharp(buffer).png()
    : sharp(buffer, { failOn: "none" });
  const meta = await pipeline.metadata();
  const origW = meta.width ?? 1;
  const origH = meta.height ?? 1;
  const maxEdge = Math.max(origW, origH);
  const resized =
    maxEdge > FACE_DETECT_MAX_EDGE
      ? pipeline.resize({
          width: origW >= origH ? FACE_DETECT_MAX_EDGE : undefined,
          height: origH > origW ? FACE_DETECT_MAX_EDGE : undefined,
          fit: "inside",
          withoutEnlargement: true,
        })
      : pipeline;
  const out = Buffer.from(await resized.toBuffer());
  const detectMeta = await sharp(out).metadata();
  const detW = detectMeta.width ?? origW;
  const detH = detectMeta.height ?? origH;
  return {
    buffer: out,
    scaleX: origW / detW,
    scaleY: origH / detH,
  };
}

async function detectFacesFromBuffer(
  human: HumanInstance,
  buffer: Buffer,
  imageId: string,
): Promise<FaceInImage[]> {
  if (!isSupportedImageBuffer(buffer)) {
    logger.warn({ imageId }, "Face extraction skipped: unsupported image type");
    return [];
  }
  const { buffer: decoded, scaleX, scaleY } = await toDecodedForDetect(buffer);
  const tf = human.tf;
  const tensor = tf.node.decodeImage(decoded, 3);

  try {
    const result = await human.detect(tensor);
    return facesFromDetectResult(result, imageId, scaleX, scaleY);
  } catch (err) {
    logger.error({ err, imageId }, "Face extraction failed");
    return [];
  } finally {
    tf.dispose(tensor);
  }
}

export async function extractFacesFromImage(
  imagePath: string,
  imageId: string,
): Promise<FaceInImage[]> {
  const work = async (): Promise<FaceInImage[]> => {
    let fileStats: Awaited<ReturnType<typeof stat>> | null = null;
    try {
      fileStats = await stat(imagePath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code !== "ENOENT") {
        logger.error(
          { err, imagePath, imageId },
          "Face extraction: stat failed",
        );
      }
    }
    if (fileStats == null || !fileStats.isFile()) {
      logger.error(
        { imageId, imagePath },
        "Face extraction skipped: missing file",
      );
      return [];
    }
    if (fileStats.size < MIN_IMAGE_BYTES) {
      return [];
    }
    if (fileStats.size > MAX_FACE_DETECT_IMAGE_BYTES) {
      logger.warn(
        {
          imageId,
          imagePath,
          size: fileStats.size,
          maxBytes: MAX_FACE_DETECT_IMAGE_BYTES,
        },
        "Face extraction skipped: file too large",
      );
      return [];
    }
    const buffer = await readFile(imagePath);
    if (buffer.length < MIN_IMAGE_BYTES) {
      return [];
    }
    if (process.env.BDD_FACE_DETECT_OFF === "1") {
      return [];
    }
    return detectFacesFromBuffer(human, buffer, imageId);
  };

  const scheduled = faceDetectChain.tail.then(() => work());
  faceDetectChain.tail = scheduled.catch((err) => {
    logger.error(
      { err, imageId, imagePath },
      "Face extraction chain step failed",
    );
  });
  return scheduled;
}

export interface ImagePersonEntry {
  personId: number;
  box?: { x: number; y: number; width: number; height: number };
  confidence: number;
  descriptor?: number[];
}

interface ClusterFace {
  imageId: string;
  box?: { x: number; y: number; width: number; height: number };
  confidence: number;
  descriptor: number[];
}

type FaceCluster = { id: number; descriptor: number[]; faces: ClusterFace[] };

function clusterFacesWithConfidence(
  faces: FaceInImage[],
  similarityFn: (a: number[], b: number[]) => number,
): FaceCluster[] {
  return faces.reduce<FaceCluster[]>((clusters, face) => {
    const best = clusters.reduce<{ idx: number; sim: number } | null>(
      (pick, cluster, idx) => {
        const sim = similarityFn(face.descriptor, cluster.descriptor);
        if (sim <= FACE_SIMILARITY_THRESHOLD) return pick;
        if (pick == null || sim > pick.sim) return { idx, sim };
        return pick;
      },
      null,
    );

    if (best == null) {
      const dc = detectorConfidence(face.detectorScore ?? undefined);
      return [
        ...clusters,
        {
          id: clusters.length + 1,
          descriptor: [...face.descriptor],
          faces: [
            {
              imageId: face.imageId,
              box: face.box,
              confidence: dc,
              descriptor: [...face.descriptor],
            },
          ],
        },
      ];
    }

    const matched = clusters[best.idx]!;
    const prevCount = matched.faces.length;
    const n = prevCount + 1;
    const descriptor = matched.descriptor.map(
      (value, i) => (value * prevCount + face.descriptor[i]!) / n,
    );
    const dc = detectorConfidence(face.detectorScore ?? undefined);
    const next: FaceCluster = {
      id: matched.id,
      descriptor,
      faces: [
        ...matched.faces,
        {
          imageId: face.imageId,
          box: face.box,
          confidence: best.sim * dc,
          descriptor: [...face.descriptor],
        },
      ],
    };
    return clusters.map((cluster, i) => (i === best.idx ? next : cluster));
  }, []);
}

/** Cosine-style similarity between two face descriptors (same as clustering). */
export async function getFaceSimilarityFn(): Promise<
  (a: number[], b: number[]) => number
> {
  return (a, b) => human.match.similarity(a, b);
}

export async function clusterAllFaces(
  faces: FaceInImage[],
): Promise<Map<string, ImagePersonEntry[]>> {
  const similarityFn = (a: number[], b: number[]) =>
    human.match.similarity(a, b);
  const clusters = clusterFacesWithConfidence(faces, similarityFn);
  const imageToEntries = new Map<string, ImagePersonEntry[]>();

  for (const cluster of clusters) {
    for (const { imageId, box, confidence, descriptor } of cluster.faces) {
      const existing = imageToEntries.get(imageId) ?? [];
      if (!existing.some((e) => e.personId === cluster.id)) {
        existing.push({
          personId: cluster.id,
          box,
          confidence,
          descriptor: [...descriptor],
        });
        imageToEntries.set(imageId, existing);
      }
    }
  }

  return imageToEntries;
}

/** L2-normalized mean of descriptors (empty in → null). */
export function centroidDescriptor(
  descriptors: readonly number[][],
): number[] | null {
  if (descriptors.length === 0) return null;
  const dim = descriptors[0]?.length ?? 0;
  if (dim === 0) return null;
  const sum = descriptors.reduce<number[]>(
    (acc, d) => d.map((v, i) => acc[i]! + v),
    Array.from({ length: dim }, () => 0),
  );
  const mean = sum.map((v) => v / descriptors.length);
  const norm = Math.sqrt(mean.reduce((s, v) => s + v * v, 0));
  return norm > 0 ? mean.map((v) => v / norm) : mean;
}

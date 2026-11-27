import type { Body } from "@/shared/gesture-evaluation";
import type { LayersModel } from "@tensorflow/tfjs";
import { FEATURE_COUNT, MODEL_PATH } from "@/shared/landmarks";

export async function loadDetector(trackBody = false) {
  const tf = await import("@tensorflow/tfjs");
  await tf.ready();
  const { createDetector, SupportedModels } = await import("@tensorflow-models/hand-pose-detection");
  const detector = await createDetector(SupportedModels.MediaPipeHands, { runtime: "tfjs", modelType: "lite", maxHands: 1 });
  let pose: import("@tensorflow-models/pose-detection").PoseDetector | undefined;
  if (trackBody) {
    try {
      const { createDetector: createPose, SupportedModels: poseModels, movenet } = await import("@tensorflow-models/pose-detection");
      pose = await createPose(poseModels.MoveNet, { modelType: movenet.modelType.SINGLEPOSE_LIGHTNING, enableSmoothing: false });
    } catch (error) {
      detector.dispose();
      throw error;
    }
  }
  return {
    async estimate(video: HTMLVideoElement) {
      // The detector reads input.width/height for DOM sources, which are zero on
      // the video element. A pixel tensor carries the actual capture dimensions.
      const frame = tf.browser.fromPixels(video);
      try {
        const [hand] = await detector.estimateHands(frame);
        let body: Body | undefined;
        if (hand && pose) {
          const [person] = await pose.estimatePoses(frame);
          const get = (name: string) => person?.keypoints.find(point => point.name === name &&
            (point.score ?? 0) >= 0.36 && Number.isFinite(point.x) && Number.isFinite(point.y));
          const nose = get("nose");
          const left = get("left_shoulder"), right = get("right_shoulder");
          if (nose && left && right) body = { nose, shoulders: [left, right] };
        }
        return { hand, body };
      } finally {
        frame.dispose();
      }
    },
    dispose: () => { detector.dispose(); pose?.dispose(); },
  };
}

export async function loadClassifier(signal: AbortSignal, bundled = false) {
  const tf = await import("@tensorflow/tfjs");
  const model: LayersModel = await tf.loadLayersModel(`${bundled ? "/models/alfabeto" : MODEL_PATH}/model.json`, { requestInit: { signal } });
  const { labels } = (model.getUserDefinedMetadata() ?? {}) as { labels?: unknown };
  if (!Array.isArray(labels) || labels.length < 2 || new Set(labels).size !== labels.length ||
    (!bundled && !labels.includes("OUTRO")) || labels.some(label => typeof label !== "string")) {
    model.dispose();
    throw new Error("Classes inválidas.");
  }
  if (model.inputs.length !== 1 || model.outputs.length !== 1 ||
    model.inputs[0].shape.length !== 2 || model.outputs[0].shape.length !== 2 ||
    model.inputs[0].shape[1] !== FEATURE_COUNT || model.outputs[0].shape[1] !== labels.length) {
    model.dispose();
    throw new Error("Dimensões incompatíveis.");
  }
  return {
    labels: labels as string[],
    dispose: () => model.dispose(),
    classify(features: number[], target: string) {
      return tf.tidy(() => {
        const input = tf.tensor2d([features], [1, FEATURE_COUNT]);
        const probabilities = (model.predict(input) as import("@tensorflow/tfjs").Tensor).dataSync();
        let best = 0;
        for (let index = 1; index < probabilities.length; index++) {
          if (probabilities[index] > probabilities[best]) best = index;
        }
        const confidence = probabilities[labels.indexOf(target)];
        const runnerUp = Math.max(...probabilities.filter((_, index) => index !== best));
        return { label: String(labels[best]), confidence, margin: probabilities[best] - runnerUp };
      });
    },
  };
}

import * as tf from "@tensorflow/tfjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { FEATURE_COUNT, normalize } from "../shared/landmarks";

const alphabet = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
const [source, output = "public/models/alfabeto"] = process.argv.slice(2);

async function train() {
  if (!source) throw new Error("Informe o diretório landmarks do dataset LibraSign.");
  await tf.setBackend("cpu");
  const training: { input: number[]; label: number }[] = [];
  const validation: typeof training = [];
  for (const [label, letter] of alphabet.entries()) {
    const rows = (await readFile(join(source, letter + ".csv"), "utf8")).trim().split(/\r?\n/);
    if (rows.length < 100) throw new Error(`Poucos exemplos para ${letter}`);
    for (const [index, row] of rows.entries()) {
      if (index % 2) continue;
      const values = row.split(",").map(Number);
      if (values.length !== 63 || !values.every(Number.isFinite)) throw new Error(`Amostra inválida: ${letter}:${index + 1}`);
      const points = Array.from({ length: 21 }, (_, i) => ({ x: values[i * 3] * 4 / 3, y: values[i * 3 + 1] }));
      const partition = index >= rows.length * 0.85 ? validation : training;
      for (const mirrored of [false, true]) {
        const input = normalize(points, mirrored);
        if (input) partition.push({ input, label });
      }
    }
  }
  const encode = (rows: typeof training) => ({
    x: tf.tensor2d(rows.map(row => row.input), [rows.length, FEATURE_COUNT]),
    y: tf.tidy(() => tf.oneHot(tf.tensor1d(rows.map(row => row.label), "int32"), alphabet.length)),
  });
  const trainSet = encode(training);
  const testSet = encode(validation);
  const model = tf.sequential({ layers: [
    tf.layers.dense({ inputShape: [FEATURE_COUNT], units: 96, activation: "relu", kernelInitializer: tf.initializers.glorotUniform({ seed: 139 }) }),
    tf.layers.dense({ units: 64, activation: "relu", kernelInitializer: tf.initializers.glorotUniform({ seed: 37 }) }),
    tf.layers.dense({ units: alphabet.length, activation: "softmax", kernelInitializer: tf.initializers.glorotUniform({ seed: 71 }) }),
  ] });
  try {
    model.compile({ optimizer: tf.train.adam(0.003), loss: "categoricalCrossentropy", metrics: ["accuracy"] });
    await model.fit(trainSet.x, trainSet.y, {
      epochs: 30, batchSize: 128, shuffle: true, validationData: [testSet.x, testSet.y],
      callbacks: { onEpochEnd(epoch, logs) {
        if ((epoch + 1) % 5 === 0) console.log(epoch + 1, logs?.val_acc ?? logs?.val_accuracy);
      } },
    });
    model.setUserDefinedMetadata({ labels: alphabet });
    await mkdir(output, { recursive: true });
    await model.save(tf.io.withSaveHandler(async artifacts => {
      if (!(artifacts.weightData instanceof ArrayBuffer)) throw new Error("Pesos inválidos.");
      await writeFile(join(output, "weights.bin"), Buffer.from(artifacts.weightData));
      await writeFile(join(output, "model.json"), JSON.stringify({
        format: "layers-model", modelTopology: artifacts.modelTopology,
        userDefinedMetadata: artifacts.userDefinedMetadata,
        weightsManifest: [{ paths: ["weights.bin"], weights: artifacts.weightSpecs }],
      }));
      return { modelArtifactsInfo: tf.io.getModelArtifactsInfoForJSON(artifacts) };
    }));
  } finally {
    tf.dispose([trainSet.x, trainSet.y, testSet.x, testSet.y]);
    model.dispose();
  }
}

void train().catch(error => { console.error(error); process.exitCode = 1; });

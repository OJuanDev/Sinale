import * as tf from "@tensorflow/tfjs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { FEATURE_COUNT, type Sample } from "../shared/landmarks";

function isSample(value: unknown): value is Sample {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<Sample>;
  return typeof row.label === "string" && /^[A-Z0-9_]{1,30}$/.test(row.label) &&
    typeof row.group === "string" && Boolean(row.group.trim()) &&
    Array.isArray(row.features) && row.features.length === FEATURE_COUNT &&
    row.features.every(feature => typeof feature === "number" && Number.isFinite(feature) && Math.abs(feature) <= 1.001);
}

async function main() {
  const [, , out, heldOut, ...files] = process.argv;
  if (!out || !heldOut || !files.length) {
    throw new Error("Uso: npm run train -- public/models/libras p03 arquivo1.json [arquivo2.json]");
  }
  const rows: Sample[] = [];
  for (const file of files) {
    const entries: unknown = JSON.parse(await readFile(file, "utf8"));
    if (!Array.isArray(entries) || !entries.every(isSample)) throw new Error(`Amostras inválidas em ${file}.`);
    rows.push(...entries);
  }
  const train = rows.filter(row => row.group !== heldOut);
  const validation = rows.filter(row => row.group === heldOut);
  const labels = [...new Set(rows.map(row => row.label))].sort();
  if (labels.length < 2 || !labels.includes("OUTRO") || labels.some(label =>
    train.filter(row => row.label === label).length < 10 || validation.filter(row => row.label === label).length < 3)) {
    throw new Error("Inclua OUTRO e pelo menos uma letra. Por classe, forneça 10 amostras de treino e 3 do participante de validação.");
  }
  const encode = (data: Sample[], split: string) => {
    const x = tf.tensor2d(data.map(row => row.features), [data.length, FEATURE_COUNT]);
    const y = tf.tidy(() => tf.oneHot(tf.tensor1d(data.map(row => labels.indexOf(row.label)), "int32"), labels.length));
    console.log(`${split}: ${data.length} amostras`);
    return { x, y };
  };
  const training = encode(train, "Treino");
  const holdout = encode(validation, "Validação");
  const model = tf.sequential({ layers: [
    tf.layers.dense({ inputShape: [FEATURE_COUNT], units: 64, activation: "relu" }),
    tf.layers.dropout({ rate: 0.15 }),
    tf.layers.dense({ units: 32, activation: "relu" }),
    tf.layers.dense({ units: labels.length, activation: "softmax" }),
  ] });
  model.compile({ optimizer: "adam", loss: "categoricalCrossentropy", metrics: ["accuracy"] });
  try {
    await model.fit(training.x, training.y, {
      epochs: 40, batchSize: 16, shuffle: true, validationData: [holdout.x, holdout.y],
      callbacks: { onEpochEnd(epoch, logs) {
        if ((epoch + 1) % 10 === 0) console.log(`Época ${epoch + 1}: validação ${(Number(logs?.val_acc ?? logs?.val_accuracy) * 100).toFixed(1)}%`);
      } },
    });
    await mkdir(out, { recursive: true });
    model.setUserDefinedMetadata({ labels });
    await model.save(tf.io.withSaveHandler(async artifacts => {
      const weights = artifacts.weightData;
      if (!(weights instanceof ArrayBuffer) || !artifacts.weightSpecs) throw new Error("Pesos ausentes.");
      const version = randomUUID();
      const shard = `weights-${version}.bin`;
      const temporary = join(out, `model-${version}.tmp`);
      await writeFile(join(out, shard), Buffer.from(weights));
      await writeFile(temporary, JSON.stringify({
        format: "layers-model", modelTopology: artifacts.modelTopology,
        userDefinedMetadata: artifacts.userDefinedMetadata,
        weightsManifest: [{ paths: [shard], weights: artifacts.weightSpecs }],
      }));
      await rename(temporary, join(out, "model.json"));
      return { modelArtifactsInfo: tf.io.getModelArtifactsInfoForJSON(artifacts) };
    }));
    console.log(`Exportado para ${out}`);
  } finally {
    tf.dispose([training.x, training.y, holdout.x, holdout.y]);
    model.dispose();
  }
}

void main().catch(error => { console.error(error); process.exitCode = 1; });

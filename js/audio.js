// Record / play / delete your own pronunciation clip for a card.
import { audioStore } from "./store.js";

const MAX_MS = 10000;
let recorder = null;
let current = null; // currently playing Audio

export function canRecord() {
  return !!(navigator.mediaDevices && window.MediaRecorder && window.isSecureContext);
}

export async function has(id) {
  return !!(await audioStore.get(id));
}

export async function play(id) {
  const blob = await audioStore.get(id);
  if (!blob) return false;
  if (current) current.pause();
  const url = URL.createObjectURL(blob);
  current = new Audio(url);
  current.onended = () => URL.revokeObjectURL(url);
  await current.play();
  return true;
}

export function remove(id) {
  return audioStore.del(id);
}

export function isRecording() {
  return !!recorder;
}

// Starts recording. Resolves when recording stops (by stop() or the time limit).
export async function record(id, onStart) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  const mimeType = types.find((t) => MediaRecorder.isTypeSupported?.(t));
  const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  recorder = rec;
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((resolve) => {
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      recorder = null;
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      if (blob.size) await audioStore.put(id, blob);
      resolve(blob.size > 0);
    };
  });
  rec.start();
  onStart?.();
  setTimeout(() => rec.state === "recording" && rec.stop(), MAX_MS);
  return done;
}

export function stop() {
  if (recorder && recorder.state === "recording") recorder.stop();
}

import JSZip from "jszip";
import { domToBlob } from "modern-screenshot";

/**
 * Creates a ZIP archive of sequentially captured images.
 * @param steps Number of steps/images to capture.
 * @param capture Function that captures and returns an image for a given step.
 * @param baseFilename Base filename used for images inside the archive.
 * @throws If steps is not a positive integer or capture fails.
 */
export async function createImageSequenceZip(
  steps: number,
  capture: (step: number) => Promise<Blob | Uint8Array>,
  baseFilename: string = "step"
): Promise<JSZip> {
  if (steps <= 0) {
    throw new Error("steps must be greater than 0");
  }

  const zip = new JSZip();
  for (let i = 0; i < steps; i++) {
    const image = await capture(i);
    zip.file(`${baseFilename}-${i + 1}.png`, image);
  }

  return zip;
}

/**
 * Captures each message in a conversation progressively and downloads a ZIP
 * containing all intermediate images.
 * @param elementId ID of the preview element to capture.
 * @param baseFilename Base filename used for generated files.
 */
export async function captureMessageSequence(
  elementId: string,
  baseFilename: string
): Promise<void> {
  const container = document.getElementById(elementId);
  if (!container) {
    throw new Error(`Element with ID "${elementId}" not found`);
  }

  const messages = Array.from(
    container.querySelectorAll<HTMLElement>("[data-message-index]")
  );
  if (messages.length === 0) {
    throw new Error("No messages to capture");
  }

  const originalDisplay = messages.map((m) => m.style.display);

  const zip = await createImageSequenceZip(
    messages.length,
    async (step) => {
      messages.forEach((msg, idx) => {
        msg.style.display = idx <= step ? originalDisplay[idx] || "" : "none";
      });

      // allow DOM updates
      await new Promise((r) => setTimeout(r, 50));
      return await domToBlob(container, { scale: 3, quality: 1 });
    },
    baseFilename
  );

  // restore original display
  messages.forEach((msg, idx) => {
    msg.style.display = originalDisplay[idx];
  });

  const blob = await zip.generateAsync({ type: "blob" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${baseFilename}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}


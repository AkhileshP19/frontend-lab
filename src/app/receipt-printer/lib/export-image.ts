import { toPng } from "html-to-image";
import type { DeskTheme } from "./desk-themes";

function sanitizeSlug(title: string): string {
  return (
    (title || "thermal-receipt")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "thermal-receipt"
  );
}

function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(",");
  const mimeMatch = meta.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function waitFrames(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

export async function exportFlatPng(
  node: HTMLElement,
  title: string,
  receiptNumber: string,
): Promise<void> {
  await waitFrames();
  const dataUrl = await toPng(node, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: "transparent",
    style: {
      transform: "none",
      transition: "none",
      margin: "0",
    },
  });
  triggerDownload(dataUrl, `${sanitizeSlug(title)}-${receiptNumber}.png`);
}

/**
 * Exports a 2x Studio Card PNG showing the flat receipt framed on the active
 * desk mat surface with a soft realistic shadow.
 */
export async function exportStudioCardPng(
  node: HTMLElement,
  title: string,
  receiptNumber: string,
  deskTheme: DeskTheme,
): Promise<void> {
  await waitFrames();
  const receiptDataUrl = await toPng(node, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: "transparent",
    style: {
      transform: "none",
      transition: "none",
      margin: "0",
    },
  });

  // Build a clean detached studio card frame styled with the active desk mat
  const frame = document.createElement("div");
  frame.style.position = "fixed";
  frame.style.left = "-99999px";
  frame.style.top = "0";
  frame.style.padding = "48px 56px";
  frame.style.display = "inline-flex";
  frame.style.flexDirection = "column";
  frame.style.alignItems = "center";
  frame.style.backgroundColor = deskTheme.studioCardBackground;
  if (deskTheme.stageStyle.backgroundImage) {
    frame.style.backgroundImage = String(deskTheme.stageStyle.backgroundImage);
  }
  if (deskTheme.stageStyle.backgroundSize) {
    frame.style.backgroundSize = String(deskTheme.stageStyle.backgroundSize);
  }
  if (deskTheme.stageStyle.backgroundPosition) {
    frame.style.backgroundPosition = String(deskTheme.stageStyle.backgroundPosition);
  }
  frame.style.borderRadius = "0px";

  const img = document.createElement("img");
  img.src = receiptDataUrl;
  img.style.display = "block";
  img.style.width = `${Math.max(240, Math.round(node.getBoundingClientRect().width))}px`;
  img.style.height = "auto";
  img.style.filter =
    "drop-shadow(0 22px 34px rgba(0, 0, 0, 0.34)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.18))";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Could not compose studio card."));
    frame.appendChild(img);
    document.body.appendChild(frame);
  });

  try {
    await waitFrames();
    const cardUrl = await toPng(frame, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: deskTheme.studioCardBackground,
    });
    triggerDownload(
      cardUrl,
      `${sanitizeSlug(title)}-${receiptNumber}-studio.png`,
    );
  } finally {
    frame.remove();
  }
}

export async function copyReceiptPngToClipboard(
  node: HTMLElement,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (
    typeof navigator === "undefined" ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== "function" ||
    typeof ClipboardItem === "undefined"
  ) {
    return {
      ok: false,
      message: "Clipboard image copy not supported in this browser — use Download PNG.",
    };
  }

  try {
    await waitFrames();
    const dataUrl = await toPng(node, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: "transparent",
      style: {
        transform: "none",
        transition: "none",
        margin: "0",
      },
    });
    const blob = dataUrlToBlob(dataUrl);
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return { ok: true };
  } catch {
    return {
      ok: false,
      message: "Could not copy image to clipboard — use Download PNG instead.",
    };
  }
}

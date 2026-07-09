import type html2canvasType from "html2canvas";
import type domtoimageType from "dom-to-image-more";
import type {
  domToPng as domToPngType,
  domToBlob as domToBlobType,
} from "modern-screenshot";

let cachedHtml2Canvas: typeof html2canvasType | null = null;
let cachedDomToImage: typeof domtoimageType | null = null;
let cachedModernScreenshot: {
  domToPng: typeof domToPngType;
  domToBlob: typeof domToBlobType;
} | null = null;

function ensureBrowser(): void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("Image export is only available in the browser.");
  }
}

async function loadHtml2Canvas(): Promise<typeof html2canvasType> {
  ensureBrowser();
  if (!cachedHtml2Canvas) {
    const mod = await import("html2canvas");
    cachedHtml2Canvas = mod.default;
  }
  return cachedHtml2Canvas;
}

async function loadDomToImage(): Promise<typeof domtoimageType> {
  ensureBrowser();
  if (!cachedDomToImage) {
    const mod = await import("dom-to-image-more");
    cachedDomToImage = mod.default;
  }
  return cachedDomToImage;
}

async function loadModernScreenshot(): Promise<{
  domToPng: typeof domToPngType;
  domToBlob: typeof domToBlobType;
}> {
  ensureBrowser();
  if (!cachedModernScreenshot) {
    const mod = await import("modern-screenshot");
    cachedModernScreenshot = {
      domToPng: mod.domToPng,
      domToBlob: mod.domToBlob,
    };
  }
  return cachedModernScreenshot;
}

/**
 * Downloads an element as an image using modern-screenshot (best quality)
 * @param elementId - The ID of the element to capture
 * @param filename - The filename for the downloaded image
 * @param removeBorder - Whether to remove border during capture
 * @param forceWidth - Optional width to force during capture
 * @param forceHeight - Optional height to force during capture
 */
async function downloadWithModernScreenshot(
  elementId: string,
  filename: string = "fake-text-message.png",
  removeBorder: boolean = false,
  forceWidth?: number,
  forceHeight?: number
): Promise<void> {
  const { domToPng } = await loadModernScreenshot();
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with ID "${elementId}" not found`);
  }

  // Store original styles to restore later
  const originalBorder = removeBorder ? element.style.border : null;
  const originalBorderRadius = removeBorder ? element.style.borderRadius : null;
  const originalWidth = element.style.width;
  const originalHeight = element.style.height;
  const originalMinWidth = element.style.minWidth;
  const originalMinHeight = element.style.minHeight;
  const originalMaxWidth = element.style.maxWidth;
  const originalMaxHeight = element.style.maxHeight;

  // Apply temporary styles for capture
  if (removeBorder) {
    element.style.border = "none";
    element.style.borderRadius = "0";
  }

  // Force specific dimensions if provided
  if (forceWidth !== undefined) {
    element.style.width = `${forceWidth}px`;
    element.style.minWidth = `${forceWidth}px`;
    element.style.maxWidth = `${forceWidth}px`;
  }
  if (forceHeight !== undefined) {
    element.style.height = `${forceHeight}px`;
    element.style.minHeight = `${forceHeight}px`;
    element.style.maxHeight = `${forceHeight}px`;
  }

  try {
    // Small delay to ensure style changes are applied
    await new Promise((resolve) => setTimeout(resolve, 50));

    const dataUrl = await domToPng(element, {
      scale: 3, // 3x scale for high DPI
      quality: 1,
      backgroundColor: "#ffffff",
      width: forceWidth,
      height: forceHeight,
      style: {
        margin: "0",
        padding: "0",
        border: removeBorder ? "none" : undefined,
        borderRadius: removeBorder ? "0" : undefined,
        width: forceWidth ? `${forceWidth}px` : undefined,
        height: forceHeight ? `${forceHeight}px` : undefined,
      },
    });

    const link = document.createElement("a");
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    // Restore all original styles
    if (removeBorder) {
      if (originalBorder !== null) {
        element.style.border = originalBorder;
      }
      if (originalBorderRadius !== null) {
        element.style.borderRadius = originalBorderRadius;
      }
    }

    element.style.width = originalWidth;
    element.style.height = originalHeight;
    element.style.minWidth = originalMinWidth;
    element.style.minHeight = originalMinHeight;
    element.style.maxWidth = originalMaxWidth;
    element.style.maxHeight = originalMaxHeight;
  }
}

/**
 * Downloads an element as an image using dom-to-image (fallback)
 * @param elementId - The ID of the element to capture
 * @param filename - The filename for the downloaded image
 */
async function downloadWithDomToImage(
  elementId: string,
  filename: string = "fake-text-message.png"
): Promise<void> {
  const domtoimage = await loadDomToImage();
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with ID "${elementId}" not found`);
  }

  const dataUrl = await domtoimage.toPng(element, {
    quality: 1,
    bgcolor: "#ffffff",
    width: element.offsetWidth * 3, // 3x resolution for high quality
    height: element.offsetHeight * 3,
    style: {
      transform: "scale(3)", // 3x scale for high DPI
      transformOrigin: "top left",
      webkitTransform: "scale(3)",
    },
  });

  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Downloads an element as an image
 * @param elementId - The ID of the element to capture
 * @param filename - The filename for the downloaded image
 * @param options - Additional options for the download
 */
export async function downloadElementAsImage(
  elementId: string,
  filename: string = "fake-text-message.png",
  options: {
    backgroundColor?: string;
    width?: number;
    height?: number;
    removeBorder?: boolean;
  } = {}
): Promise<void> {
  // Try modern-screenshot first for best quality
  try {
    console.log("Using modern-screenshot for highest quality...");
    await downloadWithModernScreenshot(
      elementId,
      filename,
      options.removeBorder,
      options.width,
      options.height
    );
    return;
  } catch (modernError) {
    console.error("Error with modern-screenshot:", modernError);
    console.log("Falling back to html2canvas...");
  }

  // Fallback to html2canvas with enhanced quality
  try {
    const html2canvas = await loadHtml2Canvas();
    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error(`Element with ID "${elementId}" not found`);
    }

    // Store original styles to restore later
    const originalWidth = element.style.width;
    const originalHeight = element.style.height;
    const originalMinWidth = element.style.minWidth;
    const originalMinHeight = element.style.minHeight;
    const originalMaxWidth = element.style.maxWidth;
    const originalMaxHeight = element.style.maxHeight;

    // Force specific dimensions if provided
    if (options.width !== undefined) {
      element.style.width = `${options.width}px`;
      element.style.minWidth = `${options.width}px`;
      element.style.maxWidth = `${options.width}px`;
    }
    if (options.height !== undefined) {
      element.style.height = `${options.height}px`;
      element.style.minHeight = `${options.height}px`;
      element.style.maxHeight = `${options.height}px`;
    }

    // Create a temporary style element to override problematic CSS
    const styleElement = document.createElement("style");
    styleElement.textContent = `
      #${elementId} * {
        color: inherit !important;
        background-color: inherit !important;
        border-color: inherit !important;
      }
      #${elementId} .bg-blue-500 {
        background-color: #3b82f6 !important;
      }
      #${elementId} .bg-gray-200 {
        background-color: #e5e7eb !important;
      }
      #${elementId} .bg-gray-800 {
        background-color: #1f2937 !important;
      }
      #${elementId} .bg-gray-900 {
        background-color: #111827 !important;
      }
      #${elementId} .bg-black {
        background-color: #000000 !important;
      }
      #${elementId} .bg-white {
        background-color: #ffffff !important;
      }
      #${elementId} .bg-gray-50 {
        background-color: #f9fafb !important;
      }
      #${elementId} .text-white {
        color: #ffffff !important;
      }
      #${elementId} .text-black {
        color: #000000 !important;
      }
      #${elementId} .text-gray-900 {
        color: #111827 !important;
      }
      #${elementId} .text-gray-500 {
        color: #6b7280 !important;
      }
      #${elementId} .text-gray-400 {
        color: #9ca3af !important;
      }
      #${elementId} .text-gray-600 {
        color: #4b5563 !important;
      }
      #${elementId} .border-gray-200 {
        border-color: #e5e7eb !important;
      }
      #${elementId} .border-gray-800 {
        border-color: #1f2937 !important;
      }
    `;
    document.head.appendChild(styleElement);

    let canvas;
    try {
      // Small delay to ensure style changes are applied
      await new Promise((resolve) => setTimeout(resolve, 50));

      canvas = await html2canvas(element, {
        backgroundColor: options.backgroundColor || "#ffffff",
        useCORS: true,
        allowTaint: true,
        width: options.width ? options.width * 2 : element.offsetWidth * 2,
        height: options.height ? options.height * 2 : element.offsetHeight * 2,
      });
    } finally {
      // Always remove the temporary style element and restore original styles
      document.head.removeChild(styleElement);

      element.style.width = originalWidth;
      element.style.height = originalHeight;
      element.style.minWidth = originalMinWidth;
      element.style.minHeight = originalMinHeight;
      element.style.maxWidth = originalMaxWidth;
      element.style.maxHeight = originalMaxHeight;
    }

    // Create download link
    const link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/png", 1.0);

    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error("Error with html2canvas:", error);
    // Try dom-to-image as final fallback
    try {
      console.log("Trying fallback with dom-to-image...");
      await downloadWithDomToImage(elementId, filename);
      return;
    } catch (fallbackError) {
      console.error("Error with dom-to-image fallback:", fallbackError);
      throw new Error(
        "Failed to download image with all methods. Please try again."
      );
    }
  }
}

/**
 * Downloads multiple elements as separate images
 * @param elements - Array of element IDs and their corresponding filenames
 */
export async function downloadMultipleElements(
  elements: Array<{ elementId: string; filename: string }>
): Promise<void> {
  try {
    for (const { elementId, filename } of elements) {
      await downloadElementAsImage(elementId, filename);
      // Add a small delay between downloads to prevent browser issues
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  } catch (error) {
    console.error("Error downloading multiple images:", error);
    throw new Error("Failed to download images. Please try again.");
  }
}

/**
 * Copies an element to clipboard using modern-screenshot (best quality)
 * @param elementId - The ID of the element to capture
 * @param forceWidth - Optional width to force during capture
 * @param forceHeight - Optional height to force during capture
 */
async function copyWithModernScreenshot(
  elementId: string,
  forceWidth?: number,
  forceHeight?: number
): Promise<void> {
  const { domToBlob } = await loadModernScreenshot();
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with ID "${elementId}" not found`);
  }

  // Store original styles to restore later
  const originalWidth = element.style.width;
  const originalHeight = element.style.height;
  const originalMinWidth = element.style.minWidth;
  const originalMinHeight = element.style.minHeight;
  const originalMaxWidth = element.style.maxWidth;
  const originalMaxHeight = element.style.maxHeight;

  // Force specific dimensions if provided
  if (forceWidth !== undefined) {
    element.style.width = `${forceWidth}px`;
    element.style.minWidth = `${forceWidth}px`;
    element.style.maxWidth = `${forceWidth}px`;
  }
  if (forceHeight !== undefined) {
    element.style.height = `${forceHeight}px`;
    element.style.minHeight = `${forceHeight}px`;
    element.style.maxHeight = `${forceHeight}px`;
  }

  try {
    // Small delay to ensure style changes are applied
    await new Promise((resolve) => setTimeout(resolve, 50));

    const blob = await domToBlob(element, {
      scale: 3, // 3x scale for high DPI
      quality: 1,
      backgroundColor: "#ffffff",
      width: forceWidth,
      height: forceHeight,
      style: {
        margin: "0",
        padding: "0",
        width: forceWidth ? `${forceWidth}px` : undefined,
        height: forceHeight ? `${forceHeight}px` : undefined,
      },
    });

    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": blob,
        }),
      ]);
    } else {
      throw new Error("Clipboard API not supported");
    }
  } finally {
    // Restore original styles
    element.style.width = originalWidth;
    element.style.height = originalHeight;
    element.style.minWidth = originalMinWidth;
    element.style.minHeight = originalMinHeight;
    element.style.maxWidth = originalMaxWidth;
    element.style.maxHeight = originalMaxHeight;
  }
}

/**
 * Copies an element to clipboard using dom-to-image (fallback)
 * @param elementId - The ID of the element to capture
 */
async function copyWithDomToImage(elementId: string): Promise<void> {
  const domtoimage = await loadDomToImage();
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with ID "${elementId}" not found`);
  }

  const blob = await domtoimage.toBlob(element, {
    quality: 1,
    bgcolor: "#ffffff",
    width: element.offsetWidth * 3, // 3x resolution for high quality
    height: element.offsetHeight * 3,
    style: {
      transform: "scale(3)", // 3x scale for high DPI
      transformOrigin: "top left",
      webkitTransform: "scale(3)",
    },
  });

  if (navigator.clipboard && window.ClipboardItem) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "image/png": blob,
      }),
    ]);
  } else {
    throw new Error("Clipboard API not supported");
  }
}

/**
 * Copies an element as an image to clipboard
 * @param elementId - The ID of the element to capture
 * @param options - Additional options for the capture
 */
export async function copyElementToClipboard(
  elementId: string,
  options: {
    backgroundColor?: string;
    width?: number;
    height?: number;
  } = {}
): Promise<void> {
  try {
    const html2canvas = await loadHtml2Canvas();
    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error(`Element with ID "${elementId}" not found`);
    }

    // Create a temporary style element to override problematic CSS
    const styleElement = document.createElement("style");
    styleElement.textContent = `
      #${elementId} * {
        color: inherit !important;
        background-color: inherit !important;
        border-color: inherit !important;
      }
      #${elementId} .bg-blue-500 {
        background-color: #3b82f6 !important;
      }
      #${elementId} .bg-gray-200 {
        background-color: #e5e7eb !important;
      }
      #${elementId} .bg-gray-800 {
        background-color: #1f2937 !important;
      }
      #${elementId} .bg-gray-900 {
        background-color: #111827 !important;
      }
      #${elementId} .bg-black {
        background-color: #000000 !important;
      }
      #${elementId} .bg-white {
        background-color: #ffffff !important;
      }
      #${elementId} .bg-gray-50 {
        background-color: #f9fafb !important;
      }
      #${elementId} .text-white {
        color: #ffffff !important;
      }
      #${elementId} .text-black {
        color: #000000 !important;
      }
      #${elementId} .text-gray-900 {
        color: #111827 !important;
      }
      #${elementId} .text-gray-500 {
        color: #6b7280 !important;
      }
      #${elementId} .text-gray-400 {
        color: #9ca3af !important;
      }
      #${elementId} .text-gray-600 {
        color: #4b5563 !important;
      }
      #${elementId} .border-gray-200 {
        border-color: #e5e7eb !important;
      }
      #${elementId} .border-gray-800 {
        border-color: #1f2937 !important;
      }
    `;
    document.head.appendChild(styleElement);

    let canvas;
    try {
      canvas = await html2canvas(element, {
        backgroundColor: options.backgroundColor || "#ffffff",
        useCORS: true,
        allowTaint: true,
        width: element.offsetWidth * 2,
        height: element.offsetHeight * 2,
      });
    } finally {
      // Always remove the temporary style element
      document.head.removeChild(styleElement);
    }

    // Convert canvas to blob
    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
        },
        "image/png",
        1.0
      );
    });

    // Copy to clipboard
    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": blob,
        }),
      ]);
    } else {
      throw new Error("Clipboard API not supported");
    }
  } catch (error) {
    console.error("Error with html2canvas clipboard:", error);
    // Try modern-screenshot first (best quality)
    try {
      console.log(
        "Trying clipboard with modern-screenshot for high quality..."
      );
      await copyWithModernScreenshot(elementId, options.width, options.height);
      return;
    } catch (modernError) {
      console.error("Error with modern-screenshot clipboard:", modernError);
      // Try dom-to-image as final fallback
      try {
        console.log("Trying clipboard fallback with dom-to-image...");
        await copyWithDomToImage(elementId);
        return;
      } catch (fallbackError) {
        console.error(
          "Error with dom-to-image clipboard fallback:",
          fallbackError
        );
        throw new Error(
          "Failed to copy to clipboard with all methods. Please try downloading instead."
        );
      }
    }
  }
}

/**
 * Validates if an element is ready for capture
 * @param elementId - The ID of the element to validate
 * @returns Whether the element is ready for capture
 */
export function validateElementForCapture(elementId: string): boolean {
  const element = document.getElementById(elementId);
  if (!element) {
    return false;
  }

  // Check if element has content
  const hasContent = element.innerHTML.trim().length > 0;

  // Check if element is visible
  const rect = element.getBoundingClientRect();
  const isVisible = rect.width > 0 && rect.height > 0;

  return hasContent && isVisible;
}

/**
 * Generates a timestamp-based filename
 * @param prefix - Prefix for the filename
 * @param extension - File extension
 * @returns Generated filename with timestamp
 */
export function generateTimestampFilename(
  prefix: string = "fake-text-message",
  extension: string = "png"
): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `${prefix}-${timestamp}.${extension}`;
}

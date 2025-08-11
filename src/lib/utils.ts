import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * iPhone Preview Dimensions Calculator
 * Calculates preview dimensions based on original iPhone conversation proportions
 */
export interface IPhoneDimensions {
  previewHeight: number;
  messagesHeight: number;
  aspectRatio: number;
}

/**
 * Calculates iPhone preview dimensions based on width and original iPhone proportions
 * @param width - The desired width in pixels (e.g., 384 for w-96)
 * @returns Object containing calculated dimensions
 */
export function calculateIPhoneDimensions(width: number): IPhoneDimensions {
  // Original iPhone conversation dimensions: 1206 x 2622 pixels
  // Aspect ratio: 2622 ÷ 1206 = 2.174 (height is 2.174 times the width)
  // This ratio ensures our preview matches real iPhone proportions
  const IPHONE_ASPECT_RATIO = 2622 / 1206; // 2.174
  
  // Calculate height dynamically based on iPhone aspect ratio
  // Height = Width × Aspect Ratio
  const previewHeight = Math.round(width * IPHONE_ASPECT_RATIO);
  
  // Calculate messages area height (total height minus UI elements)
  // UI Elements breakdown:
  // - Status bar: ~40px (time, battery, signal)
  // - Chat header: ~70px (contact name and avatar)  
  // - Message input: ~80px (text input and send button)
  // Total UI overhead: ~190px
  const UI_OVERHEAD = 190;
  const messagesHeight = previewHeight - UI_OVERHEAD;

  return {
    previewHeight,
    messagesHeight,
    aspectRatio: IPHONE_ASPECT_RATIO,
  };
}

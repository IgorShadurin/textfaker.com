/**
 * Collection of appealing gradient styles for text elements
 * Each gradient is designed to be visually striking and modern with smooth animations
 */

const gradientStyles = {
  // Classic and Professional
  classic:
    "bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Warm and Energetic
  sunset:
    "bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Fresh and Calming
  ocean:
    "bg-gradient-to-r from-teal-400 via-cyan-500 to-blue-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Nature Inspired
  forest:
    "bg-gradient-to-r from-green-400 via-emerald-500 to-teal-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Vibrant and Bold
  neon: "bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Warm and Optimistic
  golden:
    "bg-gradient-to-r from-yellow-400 via-orange-500 to-red-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Cool and Professional
  deep: "bg-gradient-to-r from-blue-800 via-blue-600 to-cyan-400 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Elegant and Luxurious
  rose: "bg-gradient-to-r from-rose-400 via-pink-500 to-yellow-500 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Rich and Sophisticated
  violet:
    "bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-700 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Fresh and Energetic
  lime: "bg-gradient-to-r from-lime-400 via-green-500 to-emerald-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Bold and Modern
  fuchsia:
    "bg-gradient-to-r from-fuchsia-500 via-purple-600 to-violet-700 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Warm and Inviting
  amber:
    "bg-gradient-to-r from-amber-400 via-orange-600 to-red-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Bright and Clean
  sky: "bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Natural and Fresh
  emerald:
    "bg-gradient-to-r from-emerald-400 via-green-500 to-teal-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Soft and Romantic
  pink: "bg-gradient-to-r from-pink-400 via-rose-500 to-red-500 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Mystical and Cosmic
  cosmic:
    "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Aurora-like Beauty
  aurora:
    "bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Fiery and Intense
  fire: "bg-gradient-to-r from-yellow-300 via-orange-500 to-red-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Full Spectrum
  spectrum:
    "bg-gradient-to-r from-green-400 via-blue-500 to-purple-600 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x",

  // Vibrant Rainbow
  rainbow:
    "bg-gradient-to-r from-red-500 via-yellow-500 via-green-500 via-blue-500 to-purple-500 bg-clip-text text-transparent bg-[length:400%_400%] animate-gradient-xy",

  // Light Grey Gradients with High Contrast Animation
  lightSmoke:
    "bg-gradient-to-r from-slate-600 via-gray-200 to-zinc-700 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  silverMist:
    "bg-gradient-to-r from-gray-700 via-slate-100 to-gray-600 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  cloudWalk:
    "bg-gradient-to-r from-neutral-600 via-gray-100 to-stone-700 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  moonlight:
    "bg-gradient-to-r from-slate-100 via-gray-600 to-zinc-100 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  pearlGlow:
    "bg-gradient-to-r from-gray-100 via-slate-700 to-neutral-100 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  mistral:
    "bg-gradient-to-r from-zinc-700 via-neutral-100 to-gray-600 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  ashWhisper:
    "bg-gradient-to-r from-stone-600 via-gray-100 to-slate-700 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  silverDawn:
    "bg-gradient-to-r from-neutral-100 via-zinc-600 to-stone-100 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  greyVelvet:
    "bg-gradient-to-r from-slate-700 via-neutral-200 to-zinc-600 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",

  softStone:
    "bg-gradient-to-r from-gray-600 via-stone-100 to-neutral-700 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",
};

export type GradientName = keyof typeof gradientStyles;

/**
 * Returns a gradient style based on the provided name
 * @param name - The name of the gradient style
 * @returns The CSS classes for the selected gradient
 */
export function getGradientStyle(name: GradientName): string {
  return gradientStyles[name] || gradientStyles.classic;
}

/**
 * Returns the total number of available gradient styles
 * @returns The number of gradient options
 */
export function getGradientCount(): number {
  return Object.keys(gradientStyles).length;
}

/**
 * Returns all available gradient names
 * @returns Array of all gradient names
 */
export function getAllGradientNames(): GradientName[] {
  return Object.keys(gradientStyles) as GradientName[];
}

/**
 * Returns all available gradient styles with their names
 * @returns Object with gradient names as keys and CSS classes as values
 */
export function getAllGradientStyles(): Record<GradientName, string> {
  return { ...gradientStyles };
}

/**
 * Highlight effects that work with gradients - using borders, shadows, and transforms
 * These don't interfere with gradient text effects
 */
const gradientCompatibleHighlights = {
  // Border-based highlights
  borderBox: "border-2 border-gray-400 px-3 py-1 rounded",
  borderBlue: "border-2 border-blue-400 px-3 py-1 rounded shadow-sm",
  borderRed: "border-2 border-red-400 px-3 py-1 rounded shadow-sm",
  borderGreen: "border-2 border-green-400 px-3 py-1 rounded shadow-sm",
  borderPurple: "border-2 border-purple-400 px-3 py-1 rounded shadow-sm",

  // Shadow-based highlights
  shadowGlow: "px-3 py-1 rounded shadow-lg shadow-gray-400/50",
  shadowBlue: "px-3 py-1 rounded shadow-lg shadow-blue-400/50",
  shadowRed: "px-3 py-1 rounded shadow-lg shadow-red-400/50",
  shadowGreen: "px-3 py-1 rounded shadow-lg shadow-green-400/50",
  shadowPurple: "px-3 py-1 rounded shadow-lg shadow-purple-400/50",

  // Transform-based highlights
  skewLeft:
    "px-4 py-1 transform -skew-x-12 inline-block border border-gray-300 rounded",
  skewRight:
    "px-4 py-1 transform skew-x-12 inline-block border border-gray-300 rounded",
  rotateLeft:
    "px-3 py-1 transform -rotate-1 inline-block border border-gray-300 rounded",
  rotateRight:
    "px-3 py-1 transform rotate-1 inline-block border border-gray-300 rounded",

  // Underline effects
  underlineThick: "border-b-4 border-gray-400 pb-1",
  underlineBlue: "border-b-4 border-blue-400 pb-1",
  underlineRed: "border-b-4 border-red-400 pb-1",
  underlineGreen: "border-b-4 border-green-400 pb-1",

  // Box shadow combinations
  boxShadow:
    "px-3 py-1 rounded-lg shadow-md bg-white/10 backdrop-blur-sm border border-white/20",
  floatingBox:
    "px-3 py-1 rounded-lg shadow-xl bg-white/5 backdrop-blur-sm border border-white/10 transform translate-y-[-2px]",
};

export type GradientHighlightName = keyof typeof gradientCompatibleHighlights;

/**
 * Returns a gradient-compatible highlight style that won't interfere with text gradients
 * @param name - The name of the gradient-compatible highlight
 * @returns CSS classes for the highlight effect
 */
export function getGradientHighlight(name: GradientHighlightName): string {
  return (
    gradientCompatibleHighlights[name] || gradientCompatibleHighlights.borderBox
  );
}

/**
 * Combines a gradient text effect with a compatible highlight effect
 * @param gradientName - Name of the gradient style
 * @param highlightName - Name of the gradient-compatible highlight
 * @returns Combined CSS classes
 */
export function getCombinedStyle(
  gradientName: GradientName,
  highlightName: GradientHighlightName,
): string {
  const gradient = getGradientStyle(gradientName);
  const highlight = getGradientHighlight(highlightName);
  return `${gradient} ${highlight}`;
}

/**
 * Returns all available gradient-compatible highlight names
 * @returns Array of all gradient highlight names
 */
export function getAllGradientHighlightNames(): GradientHighlightName[] {
  return Object.keys(gradientCompatibleHighlights) as GradientHighlightName[];
}

/**
 * Special combined styles that use both background and gradient text
 * These use a wrapper approach to achieve both effects
 */
const specialCombinedStyles = {
  // Gradient text with grey skewed backgrounds
  cloudWalkSkewGrey: {
    wrapper:
      "bg-stone-200 px-4 py-1 font-bold transform skew-x-12 inline-block rounded",
    text: "bg-gradient-to-r from-neutral-600 via-gray-100 to-stone-700 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",
  },

  lightSmokeSkewGrey: {
    wrapper:
      "bg-slate-200 px-4 py-1 font-bold transform skew-x-12 inline-block rounded",
    text: "bg-gradient-to-r from-slate-600 via-gray-200 to-zinc-700 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",
  },

  silverMistSkewGrey: {
    wrapper:
      "bg-gray-200 px-4 py-1 font-bold transform skew-x-12 inline-block rounded",
    text: "bg-gradient-to-r from-gray-700 via-slate-100 to-gray-600 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",
  },

  moonlightSkewGrey: {
    wrapper:
      "bg-zinc-200 px-4 py-1 font-bold transform skew-x-12 inline-block rounded",
    text: "bg-gradient-to-r from-slate-100 via-gray-600 to-zinc-100 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",
  },

  pearlGlowSkewGrey: {
    wrapper:
      "bg-neutral-200 px-4 py-1 font-bold transform skew-x-12 inline-block rounded",
    text: "bg-gradient-to-r from-gray-100 via-slate-700 to-neutral-100 bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-x",
  },
};

export type SpecialCombinedName = keyof typeof specialCombinedStyles;

/**
 * Returns wrapper and text classes for special combined styles
 * @param name - The name of the special combined style
 * @returns Object with wrapper and text CSS classes
 */
export function getSpecialCombinedStyle(name: SpecialCombinedName): {
  wrapper: string;
  text: string;
} {
  return specialCombinedStyles[name] || specialCombinedStyles.cloudWalkSkewGrey;
}

/**
 * Returns all available special combined style names
 * @returns Array of all special combined style names
 */
export function getAllSpecialCombinedNames(): SpecialCombinedName[] {
  return Object.keys(specialCombinedStyles) as SpecialCombinedName[];
}

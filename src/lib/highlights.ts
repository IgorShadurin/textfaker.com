/**
 * Collection of appealing highlight/background styles for text elements
 * Each highlight creates a distinctive background effect around text
 */

const highlightStyles = {
  // Classic highlights
  classic: "bg-yellow-200 dark:bg-yellow-800/40 px-2 py-1 rounded",

  // Bold box styles
  boldBox:
    "bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 px-3 py-1 rounded font-bold",

  // Colored backgrounds
  blueBox: "bg-blue-500 text-white px-3 py-1 rounded font-medium",
  redBox: "bg-red-500 text-white px-3 py-1 rounded font-medium",
  greenBox: "bg-green-500 text-white px-3 py-1 rounded font-medium",
  purpleBox: "bg-purple-500 text-white px-3 py-1 rounded font-medium",

  // Gradient backgrounds
  sunsetBg:
    "bg-gradient-to-r from-orange-400 to-pink-500 text-white px-3 py-1 rounded font-medium",
  oceanBg:
    "bg-gradient-to-r from-cyan-400 to-blue-500 text-white px-3 py-1 rounded font-medium",
  forestBg:
    "bg-gradient-to-r from-green-400 to-emerald-500 text-white px-3 py-1 rounded font-medium",
  cosmicBg:
    "bg-gradient-to-r from-purple-500 to-pink-500 text-white px-3 py-1 rounded font-medium",

  // Outlined styles
  outlineBlue: "border-2 border-blue-500 text-blue-500 px-2 py-1 rounded",
  outlineRed: "border-2 border-red-500 text-red-500 px-2 py-1 rounded",
  outlineGreen: "border-2 border-green-500 text-green-500 px-2 py-1 rounded",
  outlinePurple: "border-2 border-purple-500 text-purple-500 px-2 py-1 rounded",

  // Special effects
  neonGlow:
    "bg-cyan-400 text-black px-3 py-1 rounded shadow-lg shadow-cyan-400/50 font-bold",
  fireGlow:
    "bg-orange-500 text-white px-3 py-1 rounded shadow-lg shadow-orange-500/50 font-bold",

  // Angled/rotated styles
  rotateLeft:
    "bg-yellow-400 text-black px-3 py-1 rounded font-bold transform -rotate-1 inline-block",
  rotateRight:
    "bg-pink-400 text-white px-3 py-1 rounded font-bold transform rotate-1 inline-block",

  // Skewed styles
  skewLeft:
    "bg-indigo-500 text-white px-4 py-1 font-bold transform -skew-x-12 inline-block",
  skewRight:
    "bg-emerald-500 text-white px-4 py-1 font-bold transform skew-x-12 inline-block",

  // Light grey skewed variations
  skewGrey1:
    "bg-gray-200 text-gray-800 px-4 py-1 font-bold transform skew-x-12 inline-block",
  skewGrey2:
    "bg-gray-300 text-gray-900 px-4 py-1 font-bold transform skew-x-12 inline-block",
  skewGrey3:
    "bg-gray-100 text-gray-700 px-4 py-1 font-bold transform skew-x-12 inline-block",
  skewGrey4:
    "bg-slate-200 text-slate-800 px-4 py-1 font-bold transform skew-x-12 inline-block",
  skewGrey5:
    "bg-stone-200 text-stone-800 px-4 py-1 font-bold transform skew-x-12 inline-block",
};

export type HighlightName = keyof typeof highlightStyles;

/**
 * Returns a highlight style based on the provided name
 * @param name - The name of the highlight style
 * @returns The CSS classes for the selected highlight
 */
export function getHighlightStyle(name: HighlightName): string {
  return highlightStyles[name] || highlightStyles.classic;
}

/**
 * Returns the total number of available highlight styles
 * @returns The number of highlight options
 */
export function getHighlightCount(): number {
  return Object.keys(highlightStyles).length;
}

/**
 * Returns all available highlight names
 * @returns Array of all highlight names
 */
export function getAllHighlightNames(): HighlightName[] {
  return Object.keys(highlightStyles) as HighlightName[];
}

/**
 * Returns all available highlight styles with their names
 * @returns Object with highlight names as keys and CSS classes as values
 */
export function getAllHighlightStyles(): Record<HighlightName, string> {
  return { ...highlightStyles };
}

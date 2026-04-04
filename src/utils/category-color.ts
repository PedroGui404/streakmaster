export const CATEGORY_COLOR_PALETTE = [
  "#2563EB",
  "#7C3AED",
  "#EA580C",
  "#0891B2",
  "#16A34A",
  "#DB2777",
  "#CA8A04",
];

export function colorForCategoryTag(category: string): string {
  let h = 0;
  for (let i = 0; i < category.length; i++) {
    h = (h * 31 + category.charCodeAt(i)) | 0;
  }
  return CATEGORY_COLOR_PALETTE[Math.abs(h) % CATEGORY_COLOR_PALETTE.length];
}

/**
 * Joins truthy class names cleanly without adding a class-merging dependency.
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

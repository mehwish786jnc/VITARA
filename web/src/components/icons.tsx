/**
 * Uniform stroke-icon set for navigation — one visual weight, rounded caps to
 * match the clay aesthetic. Icons inherit `currentColor`, so they adapt to the
 * active/inactive nav colors automatically.
 */
export type IconName = 'today' | 'plan' | 'recipes' | 'calories' | 'grocery';

const PATHS: Record<IconName, JSX.Element> = {
  today: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </>
  ),
  plan: (
    <>
      <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
      <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
    </>
  ),
  recipes: (
    <>
      <path d="M12 6.5C10.3 5.1 7.7 4.2 4.5 4.2V18c3.2 0 5.8.9 7.5 2.3 1.7-1.4 4.3-2.3 7.5-2.3V4.2c-3.2 0-5.8.9-7.5 2.3Z" />
      <path d="M12 6.5v13.8" />
    </>
  ),
  calories: (
    <path d="M12 3c1.1 3.2 5 4.8 5 9.2A5 5 0 0 1 7 12.2c0-1.9.9-3.2 1.9-4.2.2 1.1.9 1.9 1.7 2.1.2-3.1.8-5.1 1.4-7.1Z" />
  ),
  grocery: (
    <>
      <circle cx="9.5" cy="20" r="1.4" />
      <circle cx="17.5" cy="20" r="1.4" />
      <path d="M2.5 3.5H5l2.3 12.1a1.6 1.6 0 0 0 1.6 1.3h8.2a1.6 1.6 0 0 0 1.6-1.3L21.5 7.5H6" />
    </>
  ),
};

export function Icon({ name, size = 22 }: { readonly name: IconName; readonly size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

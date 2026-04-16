export const defaultLaunchRegion = {
  code: 'eu-central-1',
  name: 'EU (Frankfurt)',
  city: 'Frankfurt',
  country: 'Germany',
  provider: 'contabo',
} as const;

export function formatRegionLabel({
  code,
  name,
}: {
  code?: string | null;
  name?: string | null;
}) {
  if (code === defaultLaunchRegion.code) {
    return defaultLaunchRegion.name;
  }

  return name ?? code ?? 'Unknown region';
}

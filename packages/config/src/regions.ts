export const defaultLaunchRegion = {
  code: 'ca-east-1',
  name: 'Canada (Montreal)',
  city: 'Montreal',
  country: 'Canada',
  provider: 'servarica',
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

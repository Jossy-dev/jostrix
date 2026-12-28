export const defaultLaunchRegion = {
    code: 'ca-east-1',
    name: 'Canada (Montreal)',
    city: 'Montreal',
    country: 'Canada',
    provider: 'servarica',
};
export function formatRegionLabel({ code, name, }) {
    if (code === defaultLaunchRegion.code) {
        return defaultLaunchRegion.name;
    }
    return name ?? code ?? 'Unknown region';
}
//# sourceMappingURL=regions.js.map
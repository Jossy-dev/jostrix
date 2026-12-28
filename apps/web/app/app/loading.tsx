import { PanelSkeleton } from '@/components/dashboard/state-patterns';

export default function DashboardLoading() {
  return <PanelSkeleton lines={4} />;
}

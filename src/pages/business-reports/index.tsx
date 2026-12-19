import { Navigate } from "react-router";
import { useBusinessSession } from "@/features/business/auth/useBusinessSession";
import BusinessShell from "@/features/business/dashboard/BusinessShell";
import { partnerPath } from "@/features/business/partnerPath";
import BusinessReports from "@/features/business/reports/BusinessReports";

export default function BusinessReportsPage() {
  const { session } = useBusinessSession();
  if (!session) return <Navigate to={partnerPath("/auth")} replace />;

  return (
    <BusinessShell session={session} section="reports">
      <BusinessReports session={session} />
    </BusinessShell>
  );
}

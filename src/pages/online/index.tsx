import { Navigate } from "react-router";
import { useBusinessSession } from "@/features/business/auth/useBusinessSession";
import BusinessShell from "@/features/business/dashboard/BusinessShell";
import { partnerPath } from "@/features/business/partnerPath";
import OnlineProfile from "@/features/business/online/OnlineProfile";

export default function OnlineProfilePage() {
  const { session } = useBusinessSession();
  if (!session) return <Navigate to={partnerPath("/auth")} replace />;

  return (
    <BusinessShell session={session} section="online-profile">
      <OnlineProfile session={session} />
    </BusinessShell>
  );
}

import { useState } from "react";
import type { StaffMember } from "./staff";

type Props = { member: StaffMember; className?: string };

export default function StaffAvatar({ member, className = "size-10 rounded-xl" }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initials = member.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toLocaleUpperCase("az-AZ");
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden text-xs font-bold text-white ${className}`}
      style={{ backgroundColor: member.color }}
    >
      {member.avatar && failedSrc !== member.avatar ? (
        <img
          src={member.avatar}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedSrc(member.avatar ?? null)}
        />
      ) : (
        initials
      )}
    </span>
  );
}

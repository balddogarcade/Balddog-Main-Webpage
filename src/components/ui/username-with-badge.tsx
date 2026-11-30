import React from "react";

interface UsernameWithBadgeProps {
  username: string;
  isSupporter?: boolean | null;
  className?: string;
}

export function UsernameWithBadge({
  username,
  isSupporter,
  className = "",
}: UsernameWithBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span>{username}</span>
      {isSupporter ? (
        <span
          title="Supporter de bald.dog"
          aria-label="Supporter"
          className="inline-block leading-none"
        >
          👑
        </span>
      ) : null}
    </span>
  );
}

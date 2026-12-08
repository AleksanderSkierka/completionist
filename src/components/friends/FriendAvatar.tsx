import { UserCircle } from "lucide-react";

interface FriendAvatarProps {
  avatar?: string;
  name?: string;
  large?: boolean;
}

export default function FriendAvatar({
  avatar,
  name,
  large = false,
}: FriendAvatarProps) {
  return (
    <div
      className={`friend-avatar ${
        large ? "friend-avatar-large" : ""
      }`}
    >
      {avatar ? (
        <img
          src={avatar}
          alt={`Awatar: ${name ?? "Gracz"}`}
        />
      ) : (
        <UserCircle size={large ? 42 : 30} />
      )}
    </div>
  );
}
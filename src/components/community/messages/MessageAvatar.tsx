import { useState } from "react";
import { UserCircle } from "lucide-react";

interface MessageAvatarProps {
  avatar: string;
  name: string;
}

export default function MessageAvatar({
  avatar,
  name,
}: MessageAvatarProps) {
  const [failedUrl, setFailedUrl] =
    useState<string | null>(null);

  const valid =
    /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/
      .test(avatar);

  return (
    <div className="messenger-avatar">
      {valid && failedUrl !== avatar ? (
        <img
          src={avatar}
          alt={`Awatar: ${name}`}
          onError={() => setFailedUrl(avatar)}
        />
      ) : (
        <UserCircle size={26} />
      )}
    </div>
  );
}
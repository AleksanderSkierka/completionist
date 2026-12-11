import {
  Gamepad2,
  Trophy,
  CheckCircle2,
  Circle,
} from "lucide-react";

import type {
  MessageAttachment,
} from "../../../types/messenger";

interface MessageAttachmentCardProps {
  attachment: MessageAttachment;
}

export default function MessageAttachmentCard({
  attachment,
}: MessageAttachmentCardProps) {
  if (attachment.type === "game") {
    const progress =
      attachment.totalAchievements > 0
        ? Math.round(
            attachment.completedAchievements /
            attachment.totalAchievements * 100
          )
        : 0;

    return (
      <div className="messenger-attachment-card">
        <div className="messenger-attachment-label">
          <Gamepad2 size={15} />
          Udostępniona gra
        </div>

        <div className="messenger-attachment-content">
          <div className="messenger-attachment-cover">
            <Gamepad2 size={28} />

            {attachment.coverUrl && (
              <img
                src={attachment.coverUrl}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={event => {
                  event.currentTarget.hidden = true;
                }}
              />
            )}
          </div>

          <div className="messenger-attachment-info">
            <strong>{attachment.title}</strong>

            <span>{attachment.platform}</span>

            <div className="messenger-attachment-progress">
              <div
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>

            <div className="messenger-attachment-stats">
              <span>
                {attachment.completedAchievements}/
                {attachment.totalAchievements}
                {" osiągnięć"}
              </span>

              <strong>{progress}%</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="messenger-attachment-card">
      <div className="messenger-attachment-label">
        <Trophy size={15} />
        Udostępnione osiągnięcie
      </div>

      <div className="messenger-attachment-content">
        <div className="messenger-attachment-icon">
          <Trophy size={25} />

          {attachment.iconUrl && (
            <img
              src={attachment.iconUrl}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={event => {
                event.currentTarget.hidden = true;
              }}
            />
          )}
        </div>

        <div className="messenger-attachment-info">
          <strong>{attachment.title}</strong>

          <span>{attachment.gameTitle}</span>

          <div className="messenger-attachment-tags">
            <span
              className={
                attachment.completed
                  ? "messenger-attachment-completed"
                  : ""
              }
            >
              {attachment.completed ? (
                <CheckCircle2 size={13} />
              ) : (
                <Circle size={13} />
              )}

              {attachment.completed
                ? "Zdobyte"
                : "Niezdobyte"}
            </span>

            {attachment.rarity !== null && (
              <span>
                {attachment.rarity.toLocaleString(
                  "pl-PL",
                  { maximumFractionDigits: 2 }
                )}%
              </span>
            )}

            {attachment.completed && (
              <span className="messenger-attachment-xp">
                +{attachment.xp} XP
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

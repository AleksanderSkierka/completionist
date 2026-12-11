import {
  useEffect,
  useState,
} from "react";

import {
  ThumbsUp,
} from "lucide-react";

import {
  useAuth,
} from "../../context/AuthContext";

import {
  readCommunityReputation,
} from "../../services/communityReputationService";

import "../../styles/community-reputation.css";

interface CommunityReputationCardProps {
  userId?: string;
}

type ReputationState =
  | { status: "loading" }
  | { status: "ready"; score: number }
  | { status: "error" };

function ReputationContent({
  userId,
}: {
  userId: string;
}) {
  const [state, setState] =
    useState<ReputationState>({
      status: "loading",
    });

  useEffect(() => {
    let active = true;

    readCommunityReputation(userId)
      .then(score => {
        if (!active) return;

        setState({
          status: "ready",
          score,
        });
      })
      .catch(error => {
        if (!active) return;

        console.error(
          "Community reputation:",
          error
        );

        setState({
          status: "error",
        });
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const score =
    state.status === "ready"
      ? state.score
      : null;

  const scoreClass =
    score === null
      ? ""
      : score > 0
        ? " positive"
        : score < 0
          ? " negative"
          : "";

  const formattedScore =
    score === null
      ? "—"
      : `${score > 0 ? "+" : ""}${score.toLocaleString("pl-PL")}`;

  return (
    <section
      className="community-reputation-card"
      aria-label="Reputacja społecznościowa"
      aria-busy={state.status === "loading"}
    >
      <div className="community-reputation-icon">
        <ThumbsUp size={25} />
      </div>

      <div className="community-reputation-description">
        <h3>Reputacja społecznościowa</h3>

        <p>
          {state.status === "error"
            ? "Nie udało się pobrać reputacji."
            : "Punkty zdobyte za głosy na forum"}
        </p>
      </div>

      <div
        className={
          "community-reputation-value" +
          scoreClass
        }
        aria-live="polite"
      >
        {state.status === "loading"
          ? "..."
          : formattedScore}
      </div>
    </section>
  );
}

export default function CommunityReputationCard({
  userId,
}: CommunityReputationCardProps) {
  const { user } = useAuth();

  const targetUserId =
    userId ?? user?.uid;

  if (!targetUserId) {
    return null;
  }

  return (
    <ReputationContent
      key={targetUserId}
      userId={targetUserId}
    />
  );
}

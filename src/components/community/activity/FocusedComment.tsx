import { useEffect, useRef } from "react";

export default function FocusedComment() {
  const reference = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = reference.current;

    if (!element) return;

    const article = element.closest(
      ".feed-comment"
    );

    if (!article) return;

    article.classList.add(
      "feed-comment-focused"
    );

    const frame = requestAnimationFrame(() => {
      article.scrollIntoView({
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
          ? "auto"
          : "smooth",
        block: "center",
      });
    });

    const timeout = window.setTimeout(() => {
      article.classList.remove(
        "feed-comment-focused"
      );
    }, 5000);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);

      article.classList.remove(
        "feed-comment-focused"
      );
    };
  }, []);

  return (
    <div
      ref={reference}
      className="feed-comment-focus-marker"
    />
  );
}

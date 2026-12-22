"use client";

import "@/app/pulse-studio.css";
import { useEffect } from "react";
import { Lost } from "@/components/pulse/studio/Lost";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Lost
      label="Error"
      title="This page stopped."
      dek="Something failed before it could render. That was not your fault."
      action={
        <button type="button" onClick={reset} className="bp-btn bp-btn-ink">
          Try again
        </button>
      }
    />
  );
}

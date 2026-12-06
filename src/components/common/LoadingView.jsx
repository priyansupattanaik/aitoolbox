import React from "react";
import { Loader2 } from "lucide-react";

export function LoadingView() {
  return (
    <div className="loading-view" role="status" aria-live="polite">
      <div className="loading-card">
        <Loader2 className="loading-spin" size={20} aria-hidden="true" strokeWidth={1.75} />
        <div className="loading-text">
          <div className="loading-title">Loading tools...</div>
          <div className="loading-sub">Preparing the directory.</div>
        </div>
      </div>
    </div>
  );
}

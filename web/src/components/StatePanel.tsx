import { AlertCircle, ArrowRight, RotateCcw } from "lucide-react";

interface StatePanelProps {
  glyph?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  compact?: boolean;
  tone?: "default" | "error";
}

export function StatePanel({
  glyph = "诗",
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  compact = false,
  tone = "default",
}: StatePanelProps) {
  return (
    <div
      className={`state-panel${compact ? " state-panel--compact" : ""}${
        tone === "error" ? " state-panel--error" : ""
      }`}
      role={tone === "error" ? "alert" : "status"}
    >
      <span className="state-glyph" aria-hidden="true">
        {glyph}
      </span>
      <h3 className="state-title">{title}</h3>
      {description ? <p className="state-desc">{description}</p> : null}
      {actionLabel || secondaryLabel ? (
        <div className="state-actions">
          {actionLabel && onAction ? (
            <button type="button" className="btn btn-secondary" onClick={onAction}>
              <RotateCcw size={15} aria-hidden="true" />
              {actionLabel}
            </button>
          ) : null}
          {secondaryLabel && onSecondary ? (
            <button type="button" className="text-link" onClick={onSecondary}>
              {secondaryLabel}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

interface InlineErrorProps {
  message: string;
  onRetry: () => void;
  actionLabel?: string;
}

export function InlineError({
  message,
  onRetry,
  actionLabel = "重试",
}: InlineErrorProps) {
  return (
    <div className="inline-error" role="alert">
      <AlertCircle size={17} aria-hidden="true" />
      <span>{message}</span>
      <button type="button" className="inline-retry" onClick={onRetry}>
        {actionLabel}
      </button>
    </div>
  );
}

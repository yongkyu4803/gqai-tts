type GQAIIconName =
  | "action-download"
  | "action-retry"
  | "content-archive"
  | "status-error"
  | "status-loading"
  | "status-lock"
  | "status-success";

export function GQAIIcon({ name, className }: { name: GQAIIconName; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" width="20" height="20" className={className}>
      <use href={`/brand/icons.svg#${name}`} />
    </svg>
  );
}

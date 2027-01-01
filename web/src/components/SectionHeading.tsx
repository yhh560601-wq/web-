import type { ReactNode } from "react";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
  id?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  id,
}: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div className="section-heading-copy">
        <p className="section-eyebrow">{eyebrow}</p>
        <h2 className="section-title" id={id}>
          {title}
        </h2>
        {description ? <p className="section-desc">{description}</p> : null}
      </div>
      {action ? <div className="section-heading-action">{action}</div> : null}
    </div>
  );
}

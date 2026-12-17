export interface AuthHeadingProps {
  title: string;
  description?: string;
}

export function AuthHeading({ title, description }: AuthHeadingProps) {
  return (
    <div className="mb-6 space-y-1.5">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-mist-100">
        {title}
      </h1>
      {description ? <p className="text-sm text-mist-400">{description}</p> : null}
    </div>
  );
}

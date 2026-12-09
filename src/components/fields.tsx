import { type ComponentProps, forwardRef, type ReactNode, useId } from "react";

const inputBase =
  "w-full min-h-11 rounded-md border border-navy/40 bg-white px-3 py-2 text-base text-navy placeholder:text-navy-soft/70 transition-colors hover:border-navy focus-visible:border-navy aria-[invalid=true]:border-danger aria-[invalid=true]:bg-red-50";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
};

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, error, hint, wrapperClassName = "", className = "", ...props },
  ref,
) {
  const id = useId();
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={`flex flex-col gap-1 ${wrapperClassName}`}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        ref={ref}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`${inputBase} ${className}`}
        {...props}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-sm text-navy-soft">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
});

type SelectProps = ComponentProps<"select"> & {
  label: string;
  error?: string;
  children: ReactNode;
};

export const SelectField = forwardRef<HTMLSelectElement, SelectProps>(
  function SelectField(
    { label, error, children, className = "", ...props },
    ref,
  ) {
    const id = useId();
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <select
          id={id}
          ref={ref}
          aria-invalid={error ? true : undefined}
          className={`${inputBase} ${className}`}
          {...props}
        >
          {children}
        </select>
        {error ? (
          <p className="text-sm font-medium text-danger">{error}</p>
        ) : null}
      </div>
    );
  },
);

export function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  const id = useId();
  return (
    <section className="min-w-0" aria-labelledby={id}>
      <div className="mb-3 flex items-baseline justify-between gap-3 border-b-2 border-navy pb-2">
        <h2 id={id} className="text-xl font-semibold tracking-tight">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

const btnBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const buttonStyles = {
  primary: `${btnBase} bg-sun text-navy border-2 border-navy hover:bg-sun-deep`,
  secondary: `${btnBase} border-2 border-navy bg-white text-navy hover:bg-mint-soft`,
  ghost: `${btnBase} text-navy underline-offset-4 hover:underline`,
};

type TextAreaProps = ComponentProps<"textarea"> & {
  label: string;
  hint?: string;
  wrapperClassName?: string;
};

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextAreaField(
    { label, hint, wrapperClassName = "", className = "", ...props },
    ref,
  ) {
    const id = useId();
    return (
      <div className={`flex flex-col gap-1 ${wrapperClassName}`}>
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <textarea
          id={id}
          ref={ref}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`${inputBase} min-h-24 ${className}`}
          {...props}
        />
        {hint ? (
          <p id={`${id}-hint`} className="text-sm text-navy-soft">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);

import { control } from './form-styles';

/** A labelled text field that says what is wrong with it. */
export function Field({
  name,
  label,
  error,
  optional,
  rows,
  type,
  ...input
}: {
  name: string;
  label: string;
  error?: string;
  optional?: boolean;
  /** Makes it a field for longer text. */
  rows?: number;
  type?: 'tel';
  defaultValue?: string;
  maxLength?: number;
  autoComplete?: string;
}) {
  const props = {
    ...input,
    ...{ id: name, name, className: control },
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': error ? `${name}-error` : undefined,
  };
  return (
    <div>
      <label htmlFor={name} className="font-medium">
        {label}
        {optional && (
          <span className="font-normal text-muted"> (không bắt buộc)</span>
        )}
      </label>
      {rows ? (
        <textarea {...props} rows={rows} />
      ) : (
        <input {...props} type={type} />
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm font-medium text-esc">
          {error}
        </p>
      )}
    </div>
  );
}

export function Segmented<T extends string>({ legend, name, value, options, onChange }: {
  legend: string; name: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="inline-flex flex-wrap rounded-lg border border-line bg-surface p-0.5">
        {options.map((o) => (
          <label key={o.value}
            className="cursor-pointer rounded-md px-3 py-1.5 text-sm text-muted has-[:checked]:bg-surface2 has-[:checked]:text-fg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
            <input type="radio" className="sr-only" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

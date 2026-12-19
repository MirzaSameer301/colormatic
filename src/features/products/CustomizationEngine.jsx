import { Input, Select, Textarea } from '@/components/ui';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/formatCurrency';

function formatModifierHint(choice) {
  const mod = Number(choice?.price_modifier) || 0;
  if (mod === 0) return '';
  const sign = mod > 0 ? '+' : '';
  if (choice.modifier_type === 'per_unit') return ` (${sign}${formatCurrency(mod)}/unit)`;
  if (choice.modifier_type === 'percent') return ` (${sign}${mod}%)`;
  return ` (${sign}${formatCurrency(mod)})`;
}

/**
 * Reusable database-driven customization engine.
 * Renders options defined in `product_customization_options` without hardcoded
 * per-product forms.
 */
export function CustomizationEngine({
  options = [],
  scope = 'fixed',
  values = {},
  onChange,
  errors = {},
}) {
  const applicable = options
    .filter((opt) => opt.applies_to === 'both' || opt.applies_to === scope)
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

  if (applicable.length === 0) return null;

  return (
    <div className="space-y-5">
      {applicable.map((option) => {
        const value = values[option.option_key];
        const choices = Array.isArray(option.choices) ? option.choices : [];
        const error = errors[option.option_key];

        if (option.input_type === 'select') {
          return (
            <Select
              key={option.id || option.option_key}
              label={option.label}
              required={option.is_required}
              error={error}
              value={value ?? ''}
              placeholder={`Select ${option.label.toLowerCase()}`}
              onChange={(e) => onChange(option.option_key, e.target.value)}
              options={choices.map((c) => ({
                value: c.value,
                label: `${c.label}${scope === 'fixed' ? formatModifierHint(c) : ''}`,
              }))}
            />
          );
        }

        if (option.input_type === 'radio' || option.input_type === 'swatch') {
          return (
            <fieldset key={option.id || option.option_key} className="space-y-2">
              <legend className="text-sm font-medium text-ink">
                {option.label}
                {option.is_required && <span className="ml-0.5 text-danger">*</span>}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {choices.map((choice) => {
                  const selected = String(value ?? '') === String(choice.value);
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      onClick={() => onChange(option.option_key, choice.value)}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-control border px-3.5 py-2.5 text-left text-sm transition-colors',
                        selected
                          ? 'border-accent-hover bg-accent-soft text-ink font-medium'
                          : 'border-border bg-surface text-ink hover:border-border-strong'
                      )}
                    >
                      <span>{choice.label}</span>
                      {scope === 'fixed' && Number(choice.price_modifier) > 0 && (
                        <span className="shrink-0 text-xs text-muted">
                          +{formatCurrency(choice.price_modifier)}
                          {choice.modifier_type === 'per_unit' ? '/u' : ''}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {error && <p className="text-xs font-medium text-danger">{error}</p>}
            </fieldset>
          );
        }

        if (option.input_type === 'checkbox') {
          const choice = choices[0];
          return (
            <label
              key={option.id || option.option_key}
              className="flex cursor-pointer items-start gap-3 rounded-control border border-border bg-surface px-3.5 py-3 transition-colors hover:border-border-strong"
            >
              <input
                type="checkbox"
                checked={Boolean(value)}
                onChange={(e) => onChange(option.option_key, e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border-strong accent-[#C76B42]"
              />
              <span className="text-sm text-ink">
                <span className="font-medium">{option.label}</span>
                {choice && (
                  <span className="block text-xs text-muted">{choice.label}</span>
                )}
              </span>
            </label>
          );
        }

        if (option.input_type === 'dimensions') {
          return (
            <Input
              key={option.id || option.option_key}
              label={option.label}
              required={option.is_required}
              error={error}
              value={value ?? ''}
              placeholder="e.g. 10 × 6 × 4 inches"
              onChange={(e) => onChange(option.option_key, e.target.value)}
            />
          );
        }

        if (option.input_type === 'number') {
          return (
            <Input
              key={option.id || option.option_key}
              type="number"
              label={option.label}
              required={option.is_required}
              error={error}
              value={value ?? ''}
              onChange={(e) => onChange(option.option_key, e.target.value)}
            />
          );
        }

        if (option.input_type === 'textarea') {
          return (
            <Textarea
              key={option.id || option.option_key}
              label={option.label}
              required={option.is_required}
              error={error}
              rows={3}
              value={value ?? ''}
              placeholder={`Enter ${option.label.toLowerCase()}…`}
              onChange={(e) => onChange(option.option_key, e.target.value)}
            />
          );
        }

        return (
          <Input
            key={option.id || option.option_key}
            label={option.label}
            required={option.is_required}
            error={error}
            value={value ?? ''}
            placeholder={`Enter ${option.label.toLowerCase()}…`}
            onChange={(e) => onChange(option.option_key, e.target.value)}
          />
        );
      })}
    </div>
  );
}

import { useId, type ComponentPropsWithRef, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from '../lib/cn';
import { Icon } from './Icon';

/* ---------- FormField: label, hint and error around any control ---------- */

export interface FormFieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({ label, hint, error, required, htmlFor, className, children }: FormFieldProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      {label && (
        <label className="text-ui font-medium text-fg-heading" htmlFor={htmlFor}>
          {label}
          {required && <span className="ml-0.5 text-negative">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <span className="text-sm text-negative">{error}</span>
      ) : (
        hint && <span className="text-sm text-fg-subtle">{hint}</span>
      )}
    </div>
  );
}

interface FieldChrome {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
}

/** Border, focus, error and disabled states of input, select and textarea. */
export const CONTROL =
  'w-full min-w-0 rounded-md border border-line bg-surface text-ui text-fg-heading transition-[border-color,box-shadow] placeholder:text-fg-placeholder hover:border-line-strong focus:border-action focus:ring-3 focus:ring-blue-100 focus:outline-none aria-[invalid=true]:border-negative disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-subtle';

/* ---------- TextField ---------- */

export interface TextFieldProps extends Omit<ComponentPropsWithRef<'input'>, 'size'>, FieldChrome {
  icon?: LucideIcon;
  size?: 'sm' | 'md';
}

/** Text field. Use type="date", "number", "email" etc. to match the data. */
export function TextField({ label, hint, error, icon, size = 'md', id, required, className, ...props }: TextFieldProps) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <FormField label={label} hint={hint} error={error} required={required} htmlFor={inputId}>
      <div className="relative flex min-w-0 items-center">
        {icon && <Icon icon={icon} tone="muted" className="pointer-events-none absolute left-3" />}
        <input
          id={inputId}
          className={cn(CONTROL, 'h-9 px-3', size === 'sm' && 'h-8 text-sm', icon && 'pl-9', className)}
          aria-invalid={error ? true : undefined}
          required={required}
          {...props}
        />
      </div>
    </FormField>
  );
}

/** Search field with a magnifier, for list toolbars. */
export function SearchInput({ placeholder = 'Search', size = 'sm', ...props }: Omit<TextFieldProps, 'icon' | 'type'>) {
  return <TextField type="search" icon={Search} placeholder={placeholder} size={size} {...props} />;
}

/* ---------- TextArea ---------- */

export interface TextAreaProps extends ComponentPropsWithRef<'textarea'>, FieldChrome {}

export function TextArea({ label, hint, error, id, required, className, ...props }: TextAreaProps) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <FormField label={label} hint={hint} error={error} required={required} htmlFor={inputId}>
      <textarea
        id={inputId}
        className={cn(CONTROL, 'min-h-22 resize-y px-3 py-2', className)}
        aria-invalid={error ? true : undefined}
        required={required}
        {...props}
      />
    </FormField>
  );
}

/* ---------- Select ---------- */

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<ComponentPropsWithRef<'select'>, 'size'>, FieldChrome {
  options: SelectOption[];
  /** Empty first option, e.g. "Select...". */
  placeholder?: string;
  size?: 'sm' | 'md';
}

export function Select({ label, hint, error, options, placeholder, size = 'md', id, required, className, ...props }: SelectProps) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <FormField label={label} hint={hint} error={error} required={required} htmlFor={inputId}>
      <div className="relative flex min-w-0 items-center">
        <select
          id={inputId}
          className={cn(CONTROL, 'h-9 cursor-pointer appearance-none pr-[34px] pl-3', size === 'sm' && 'h-8 text-sm', className)}
          aria-invalid={error ? true : undefined}
          required={required}
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon icon={ChevronDown} tone="muted" className="pointer-events-none absolute right-2.5" />
      </div>
    </FormField>
  );
}

/* ---------- Checkbox, RadioGroup, Switch ---------- */

const CHECK_LABEL = 'inline-flex cursor-pointer items-center gap-2 text-ui text-fg';
const CHECK_INPUT = 'm-0 size-4 cursor-pointer accent-action';

export interface CheckboxProps extends Omit<ComponentPropsWithRef<'input'>, 'type'> {
  label: ReactNode;
}

export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label className={cn(CHECK_LABEL, className)}>
      <input type="checkbox" className={CHECK_INPUT} {...props} />
      {label}
    </label>
  );
}

export interface RadioGroupProps {
  name: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  label?: ReactNode;
  /** Options side by side. */
  inline?: boolean;
}

export function RadioGroup({ name, options, value, onChange, label, inline = false }: RadioGroupProps) {
  return (
    <FormField label={label}>
      <div className={cn('flex', inline ? 'flex-row flex-wrap gap-4' : 'flex-col gap-2')} role="radiogroup">
        {options.map((option) => (
          <label key={option.value} className={CHECK_LABEL}>
            <input
              type="radio"
              className={CHECK_INPUT}
              name={name}
              value={option.value}
              checked={option.value === value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </FormField>
  );
}

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="inline-flex cursor-pointer items-center gap-2 text-ui text-fg disabled:cursor-not-allowed disabled:opacity-50"
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span className={cn('relative h-[18px] w-8 flex-none rounded-[9px] transition-colors', checked ? 'bg-action' : 'bg-neutral-400')}>
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-3.5 rounded-full bg-white shadow-[0_1px_2px_rgb(22_26_48/0.25)] transition-transform',
            checked && 'translate-x-3.5',
          )}
        />
      </span>
      {label}
    </button>
  );
}

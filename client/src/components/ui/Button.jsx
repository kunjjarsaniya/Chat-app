const variants = {
  primary: 'ui-button-primary',
  secondary: 'ui-button-secondary',
  ghost: 'ui-button-ghost',
  danger: 'ui-button-secondary !border-[rgb(var(--danger)/0.16)] !text-[rgb(var(--danger))] hover:!bg-[rgb(var(--danger)/0.08)]',
}

const sizes = {
  sm: '!min-h-9 !px-3 !text-sm !rounded-full',
  md: '!min-h-11 !px-4',
  lg: '!min-h-[50px] !px-5',
}

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  onClick,
  disabled,
  className = '',
  ...props
}) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={`${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
    {...props}
  >
    {children}
  </button>
)

export default Button

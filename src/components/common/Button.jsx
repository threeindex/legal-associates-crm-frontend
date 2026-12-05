import { Link } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button as UiButton, buttonVariants } from '@/components/ui/button';

/**
 * App button, built on the shadcn Button primitive. Props are unchanged:
 * variant, size, icon, iconRight, loading, to (router link), href, disabled, disabledReason.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  to,
  href,
  disabled,
  disabledReason,
  className,
  children,
  type = 'button',
  ...props
}) {
  const isDisabled = disabled || loading;
  const classes = cn(buttonVariants({ variant, size }), className);
  const iconSize = size === 'xs' || size === 'sm' ? 14 : 15;
  const content = (
    <>
      {loading ? <LoaderCircle size={iconSize} className='animate-spin' /> : Icon ? <Icon size={iconSize} /> : null}
      {children}
      {IconRight ? <IconRight size={iconSize} /> : null}
    </>
  );

  if (to && !isDisabled) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  if (href && !isDisabled) {
    return (
      <a href={href} className={classes} {...props}>
        {content}
      </a>
    );
  }
  return (
    <UiButton
      type={type}
      variant={variant}
      size={size}
      disabled={isDisabled}
      title={disabled && disabledReason ? disabledReason : props.title}
      className={className}
      {...props}
    >
      {content}
    </UiButton>
  );
}

/** Round icon-only button. variant: ghost (default) or outline. */
export function IconButton({ icon: Icon, label, size = 'md', variant = 'ghost', className, ...props }) {
  return (
    <UiButton
      type='button'
      variant={variant === 'ghost' ? 'ghost' : 'secondary'}
      size={size === 'sm' ? 'icon-sm' : 'icon'}
      aria-label={label}
      title={label}
      className={cn('disabled:opacity-40', className)}
      {...props}
    >
      <Icon size={size === 'sm' ? 16 : 18} />
    </UiButton>
  );
}

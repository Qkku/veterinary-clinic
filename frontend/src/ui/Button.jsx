import { Link } from 'react-router-dom';

const cls = (variant, size, extra) =>
  ['btn', `btn-${variant}`, size === 'sm' && 'btn-sm', extra].filter(Boolean).join(' ');

/** variant: primary | secondary | ghost | danger */
export function Button({ variant = 'primary', size, className, type = 'button', ...props }) {
  return <button type={type} className={cls(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant = 'primary', size, className, ...props }) {
  return <Link className={cls(variant, size, className)} {...props} />;
}

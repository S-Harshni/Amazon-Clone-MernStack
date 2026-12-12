import Icon from './Icon';

const icons = { info: 'info', success: 'check', danger: 'alert', warning: 'alert' };

export default function MessageBox({ variant = 'info', children }) {
  return (
    <div className={`alert alert-${variant}`} role={variant === 'danger' ? 'alert' : 'status'}>
      <Icon name={icons[variant] || 'info'} size={18} />
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({ icon = 'package', title, children, action }) {
  return (
    <div className="empty">
      <Icon name={icon} size={36} />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

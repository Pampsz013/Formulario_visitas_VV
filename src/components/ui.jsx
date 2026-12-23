const cx = (...classes) => classes.filter(Boolean).join(' ');

export const Card = ({ children, className = '' }) => (
  <section className={cx('mb-3 rounded-xl border border-emerald-950/70 bg-[#15201d] p-3 shadow-xl shadow-black/10 sm:rounded-2xl sm:p-4', className)}>
    {children}
  </section>
);

export const CardTitle = ({ children }) => (
  <h2 className="mb-3 border-l-4 border-emerald-500 pl-3 font-[var(--font-heading)] text-xl font-bold text-slate-100">{children}</h2>
);

export const Button = ({ children, variant = 'secondary', type = 'button', className = '', ...props }) => {
  const variants = {
    primary: 'border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-500',
    secondary: 'border-slate-600 bg-[#1d2a26] text-slate-200 hover:bg-[#26352f]',
    danger: 'border-red-900/70 bg-red-950/60 text-red-300 hover:bg-red-950',
  };
  return (
    <button
      type={type}
      className={cx(
        'inline-flex min-h-11 items-center justify-center rounded-xl border px-4 py-2 font-semibold transition',
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export const Hint = ({ children }) => (
  <p className="text-sm text-slate-400">{children}</p>
);

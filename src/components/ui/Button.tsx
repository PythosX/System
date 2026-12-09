import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'cyan' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    const variants: Record<string, string> = {
      primary:
        'bg-[#9B72FF] text-[#090914] font-semibold hover:bg-[#ad8aff] shadow-[0_0_20px_rgba(155,114,255,0.3)]',
      cyan: 'bg-[#35D9F5] text-[#090914] font-semibold hover:bg-[#5ce2f8] shadow-[0_0_20px_rgba(53,217,245,0.28)]',
      outline:
        'border border-[#9B72FF]/35 bg-[#141426]/70 text-[#F5F3FF] hover:border-[#35D9F5]/60 hover:bg-[#1B1930]',
      ghost: 'text-[#A5A0B8] hover:text-[#F5F3FF] hover:bg-[#1B1930]/70',
      danger: 'bg-[#F87171]/15 text-[#F87171] border border-[#F87171]/35 hover:bg-[#F87171]/25',
    };

    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs rounded-lg',
      md: 'h-10 px-4 text-sm rounded-xl',
      lg: 'h-11 px-5 text-base rounded-xl',
      icon: 'h-10 w-10 rounded-xl flex items-center justify-center',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

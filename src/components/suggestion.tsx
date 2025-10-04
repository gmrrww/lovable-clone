'use client';

import { Button } from '@/components/ui/8bit/button';
import { cn } from '@/lib/utils';
import type { ComponentProps } from 'react';
import posthog from 'posthog-js';

export type SuggestionsProps = ComponentProps<'div'>;

export const Suggestions = ({
  className,
  children,
  ...props
}: SuggestionsProps) => (
  <div className="w-full flex justify-center" {...props}>
    <div className={cn('flex flex-wrap items-center justify-center gap-4', className)}>
      {children}
    </div>
  </div>
);

export type SuggestionProps = Omit<ComponentProps<typeof Button>, 'onClick'> & {
  suggestion: string;
  onClick?: (suggestion: string) => void;
};

export const Suggestion = ({
  suggestion,
  onClick,
  className,
  variant = 'outline',
  size = 'default',
  children,
  ...props
}: SuggestionProps) => {
  const handleClick = () => {
    posthog.capture('suggestion_clicked', { suggestion });
    onClick?.(suggestion);
  };

  return (
    <Button
      font="retro"
      className={cn('cursor-pointer px-6 py-3 text-sm font-bold tracking-wide hover:bg-primary/10 transition-colors', className)}
      onClick={handleClick}
      size={size}
      type="button"
      variant={variant}
      {...props}
    >
      {children || suggestion}
    </Button>
  );
};

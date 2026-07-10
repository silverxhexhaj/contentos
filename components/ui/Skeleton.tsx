'use client';

import * as React from 'react';
import { cn } from './cn';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  height?: number | string;
  radius?: number | string;
}

export function Skeleton({ height = 16, radius, className, style, ...rest }: SkeletonProps) {
  return (
    <div
      className={cn('w-full', className || null)}
      style={{
        height,
        borderRadius: radius ?? 'var(--radius-input)',
        backgroundImage: 'linear-gradient(90deg, #e7eded 0%, #f0f4f4 50%, #e7eded 100%)',
        backgroundSize: '920px 100%',
        animation: 'shimmer 1.4s ease-in-out infinite',
        ...style,
      }}
      {...rest}
    />
  );
}

export default Skeleton;

import { UnstyledButton } from '@mantine/core';
import type { ReactNode } from 'react';
import classes from './DayTimeline.module.css';

/** A day from top to bottom as a way with stops: what is behind is travelled. */
export function DayTimeline({ children }: Readonly<{ children: ReactNode }>): React.JSX.Element {
  return <ol className={classes.timeline}>{children}</ol>;
}

interface TimelineStopProps {
  time: string;
  isPassed: boolean;
  isSelected: boolean;
  onSelect: () => void;
  children: ReactNode;
}

export function TimelineStop({
  time,
  isPassed,
  isSelected,
  onSelect,
  children,
}: Readonly<TimelineStopProps>): React.JSX.Element {
  return (
    <li className={classes.stop} data-passed={isPassed || undefined}>
      <span className={classes.time}>{time}</span>
      <span className={classes.mark} data-selected={isSelected || undefined} />
      <UnstyledButton
        variant={isPassed ? 'row' : 'choice'}
        className={classes.entry}
        aria-pressed={isSelected}
        onClick={onSelect}
      >
        {children}
      </UnstyledButton>
    </li>
  );
}

/** Time between two stops with nobody booked. */
export function TimelineGap({
  isPassed,
  children,
}: Readonly<{ isPassed: boolean; children: ReactNode }>): React.JSX.Element {
  return (
    <li className={classes.gap} data-passed={isPassed || undefined}>
      {children}
    </li>
  );
}

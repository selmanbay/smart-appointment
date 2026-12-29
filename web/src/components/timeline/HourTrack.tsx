import { Box } from '@mantine/core';
import classes from './HourTrack.module.css';

const FIRST_HOUR = 7;
const LAST_HOUR = 20;
const TRACK_MINUTES = (LAST_HOUR - FIRST_HOUR) * 60;
const SCALE = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];

export interface HourSpan {
  /** Clock times such as "09:00". */
  start: string;
  end: string;
}

/** How far along the track a clock time is, 0 to 100. */
function toPosition(clockTime: string): number {
  const [hours = 0, minutes = 0] = clockTime.split(':').map(Number);
  const minutesFromStart = (hours - FIRST_HOUR) * 60 + minutes;
  return Math.min(100, Math.max(0, (minutesFromStart / TRACK_MINUTES) * 100));
}

function toPercent(position: number): string {
  return `${String(position)}%`;
}

/** The hours above a list of tracks; the same scale for every one of them. */
export function HourScale(): React.JSX.Element {
  return (
    <div className={classes.scale} aria-hidden>
      {SCALE.map((clockTime) => (
        <Box key={clockTime} component="span" left={toPercent(toPosition(clockTime))}>
          {clockTime}
        </Box>
      ))}
    </div>
  );
}

/** One day from morning to evening with the given spans filled in. */
export function HourTrack({ spans }: Readonly<{ spans: HourSpan[] }>): React.JSX.Element {
  return (
    <span className={classes.track} aria-hidden>
      {spans.map((span) => {
        const start = toPosition(span.start);
        return (
          <Box
            key={span.start}
            component="span"
            className={classes.span}
            left={toPercent(start)}
            w={toPercent(Math.max(0, toPosition(span.end) - start))}
          >
            <span>{span.start}</span>
            <span>{span.end}</span>
          </Box>
        );
      })}
    </span>
  );
}

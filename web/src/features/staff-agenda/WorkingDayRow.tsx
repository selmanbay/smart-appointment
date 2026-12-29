import {
  Box,
  Collapse,
  Grid,
  SimpleGrid,
  Switch,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core';
import { HourTrack } from '../../components/timeline/HourTrack';
import { isDraftValid, toWorkingSpans, WEEKDAYS, type WorkingDayDraft } from './workingDayDraft';

type TimeField = 'startTime' | 'endTime' | 'breakStart' | 'breakEnd';

const TIME_FIELDS: { field: TimeField; label: string; placeholder: string }[] = [
  { field: 'startTime', label: 'Start', placeholder: '09:00' },
  { field: 'breakStart', label: 'Break start', placeholder: '12:00' },
  { field: 'breakEnd', label: 'Break end', placeholder: '13:00' },
  { field: 'endTime', label: 'End', placeholder: '17:00' },
];

interface WorkingDayRowProps {
  draft: WorkingDayDraft;
  isOpen: boolean;
  onToggleOpen: () => void;
  onUpdate: (patch: Partial<WorkingDayDraft>) => void;
}

/** One weekday: on or off, its hours as a bar, and the times behind the bar when it is pressed. */
export function WorkingDayRow({
  draft,
  isOpen,
  onToggleOpen,
  onUpdate,
}: Readonly<WorkingDayRowProps>): React.JSX.Element {
  const label = WEEKDAYS.find((entry) => entry.value === draft.dayOfWeek)?.label ?? '';
  return (
    <Box>
      <Grid gap={{ base: 10, sm: 24 }} align="center">
        <Grid.Col span={{ base: 12, sm: 3 }}>
          <Switch
            label={label}
            checked={draft.isEnabled}
            onChange={(event) => {
              onUpdate({ isEnabled: event.currentTarget.checked });
            }}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 9 }}>
          {draft.isEnabled ? (
            <UnstyledButton
              variant="block"
              display="block"
              w="100%"
              aria-expanded={isOpen}
              aria-label={`${label}, ${draft.startTime} to ${draft.endTime}, change the times`}
              onClick={onToggleOpen}
            >
              <HourTrack spans={toWorkingSpans(draft)} />
            </UnstyledButton>
          ) : (
            <Text c="dimmed" lh="40px">
              Day off
            </Text>
          )}
        </Grid.Col>
      </Grid>
      <Collapse expanded={isOpen && draft.isEnabled}>
        <WorkingDayTimes label={label} draft={draft} onUpdate={onUpdate} />
      </Collapse>
    </Box>
  );
}

function WorkingDayTimes({
  label,
  draft,
  onUpdate,
}: Readonly<
  Pick<WorkingDayRowProps, 'draft' | 'onUpdate'> & { label: string }
>): React.JSX.Element {
  return (
    <Grid gap={24} pt="md">
      <Grid.Col span={{ base: 12, sm: 9 }} offset={{ base: 0, sm: 3 }}>
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
          {TIME_FIELDS.map(({ field, label: fieldLabel, placeholder }) => (
            <TextInput
              key={field}
              label={fieldLabel}
              aria-label={`${label} ${fieldLabel.toLowerCase()}`}
              placeholder={placeholder}
              value={draft[field]}
              onChange={(event) => {
                onUpdate({ [field]: event.currentTarget.value });
              }}
            />
          ))}
        </SimpleGrid>
        {!isDraftValid(draft) && (
          <Text size="sm" c="red" mt="xs">
            Enter times in order, for example 09:00, 12:00, 13:00 and 17:00.
          </Text>
        )}
      </Grid.Col>
    </Grid>
  );
}

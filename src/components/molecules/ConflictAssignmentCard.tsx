import { AssignmentDto, Event } from '../../types/entities';
import { Button, Card, Text, Title } from '@mantine/core';
import dayjs from 'dayjs';
import { conf } from '../../../conf';
import { IconClockEdit } from '@tabler/icons-react';

export function ConflictAssignmentCard({
    assignment,
    conflictedEvent,
    conflictingEvent,
    onReschedule
}: {
    assignment: AssignmentDto;
    conflictedEvent?: Event;
    conflictingEvent?: Event;
    onReschedule: (assignmentId: string) => void;
}) {
    const oldRange = `${dayjs.unix(assignment.startDate).format(conf.dateFormat)} ${dayjs.unix(assignment.startDate).format(conf.timeFormat)} - ${dayjs.unix(assignment.endDate).format(conf.timeFormat)}`;
    const newRange =
        conflictedEvent && conflictingEvent
            ? `${dayjs.unix(conflictedEvent.endDate).format(conf.dateTimeFormat)} - ${dayjs.unix(conflictingEvent.startDate).format(conf.dateTimeFormat)}`
            : undefined;

    return (
        <Card
            w={'100%'}
            padding="0"
            radius="md"
            shadow="sm"
            style={{
                flexShrink: 0,
                backgroundColor: 'white',
                flexDirection: 'column'
            }}
        >
            <Card.Section
                p="0.75rem"
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '0.5rem'
                }}
            >
                <Title
                    order={4}
                    style={{
                        display: '-webkit-box',
                        WebkitBoxOrient: 'vertical',
                        WebkitLineClamp: 1,
                        overflow: 'hidden',
                        fontSize: '0.875rem'
                    }}
                    fw={'bold'}
                    c="black"
                >
                    {assignment.task.name}
                </Title>
                <Text size="0.8rem" fw={'bold'} c="dimmed" td="line-through">
                    {oldRange}
                </Text>
            </Card.Section>

            <Card.Section
                p="0.75rem"
                pt="0"
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem'
                }}
            >
                {newRange && (
                    <Text size="0.8rem" fw={'bold'} c="orange.7">
                        New window: {newRange}
                    </Text>
                )}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.25rem'
                    }}
                >
                    <Text size="0.875rem" lineClamp={1} c={'dimmed'}>
                        {assignment.worker.name}
                    </Text>
                    <Button
                        leftSection={<IconClockEdit size={16} />}
                        variant="subtle"
                        color="orange"
                        size="xs"
                        onClick={() => onReschedule(assignment.id)}
                    >
                        Reschedule
                    </Button>
                </div>
            </Card.Section>
        </Card>
    );
}

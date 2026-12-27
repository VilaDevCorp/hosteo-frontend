import { Badge, Button, Card, Text, Title } from '@mantine/core';
import { IconArrowRight, IconCalendarEvent } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { conf } from '../../../conf';
import { Event } from '../../types/entities';

export function OverlappingEventCard({
    event,
    onNavigateToDate
}: {
    event: Event;
    onNavigateToDate?: (unixDate: number) => void;
}) {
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
                    alignItems: 'center',
                    gap: '0.5rem'
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        minWidth: 0
                    }}
                >
                    <IconCalendarEvent
                        size={16}
                        color="var(--mantine-color-blue-6)"
                        style={{ flexShrink: 0 }}
                    />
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
                        {event.name}
                    </Title>
                </div>
                <Badge size="xs" variant="light" color="blue">
                    {event.source}
                </Badge>
            </Card.Section>
            <Card.Section
                p="0.75rem"
                pt="0"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.25rem'
                }}
            >
                <Text size="0.8rem" c="dimmed">
                    {dayjs.unix(event.startDate).format(conf.dateTimeFormat)}
                    {' - '}
                    {dayjs.unix(event.endDate).format(conf.dateTimeFormat)}
                </Text>
                {onNavigateToDate && (
                    <Button
                        rightSection={<IconArrowRight size={14} />}
                        variant="subtle"
                        size="xs"
                        onClick={() => onNavigateToDate(event.startDate)}
                    >
                        Navigate to
                    </Button>
                )}
            </Card.Section>
        </Card>
    );
}

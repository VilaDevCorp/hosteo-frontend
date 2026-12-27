import { Button, Card, Text, Title } from '@mantine/core';
import { IconArrowRight, IconChecklist } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { conf } from '../../../conf';
import { AssignmentDto } from '../../types/entities';

export function OverlappingAssignmentCard({
    assignment,
    onNavigateToDate
}: {
    assignment: AssignmentDto;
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
                    <IconChecklist
                        size={16}
                        color="var(--mantine-color-orange-6)"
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
                        {assignment.task.name}
                    </Title>
                </div>
                <Text size="0.8rem" fw={'bold'}>
                    {dayjs.unix(assignment.startDate).format(conf.dateFormat)}{' '}
                    {dayjs.unix(assignment.startDate).format(conf.timeFormat)}
                    {' - '}
                    {dayjs.unix(assignment.endDate).format(conf.timeFormat)}
                </Text>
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
                <Text size="0.875rem" lineClamp={1} c="dimmed">
                    {assignment.worker.name}
                </Text>
                {onNavigateToDate && (
                    <Button
                        rightSection={<IconArrowRight size={14} />}
                        variant="subtle"
                        size="xs"
                        onClick={() => onNavigateToDate(assignment.startDate)}
                    >
                        Navigate to
                    </Button>
                )}
            </Card.Section>
        </Card>
    );
}

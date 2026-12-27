import { Accordion, Drawer, Tabs, Text } from '@mantine/core';
import {
    IconAlertTriangle,
    IconChecklist,
    IconClockEdit
} from '@tabler/icons-react';
import { ConflictDto, JobsInfo } from '../../types/entities';
import { JobsIndicator } from '../atoms/JobsIndicator';
import { JobEvent } from '../molecules/JobEvent';
import { ConflictAccordionItem } from '../molecules/ConflictAccordionItem';
import { useQuery } from '@tanstack/react-query';

export function JobsDrawer({
    opened,
    onClose,
    onNavigateToDate
}: {
    opened: boolean;
    onClose: () => void;
    onNavigateToDate?: (unixDate: number) => void;
}) {
    const { data: jobsInfo } = useQuery<JobsInfo>({
        queryKey: ['schedulerInfo', 'jobs'],
        enabled: false
    });

    const { data: conflictsData } = useQuery<ConflictDto[]>({
        queryKey: ['schedulerInfo', 'conflicts'],
        enabled: false
    });

    const unassignedJobs = jobsInfo?.unassignedJobs ?? [];
    const uncompletedJobs = jobsInfo?.uncompletedJobs ?? [];
    const conflicts = conflictsData ?? [];

    return (
        <Drawer
            opened={opened}
            onClose={onClose}
            title={<JobsIndicator />}
            size="lg"
            position="right"
        >
            <Tabs defaultValue="unassigned">
                <Tabs.List grow>
                    <Tabs.Tab
                        value="unassigned"
                        leftSection={
                            <IconClockEdit
                                size={16}
                                color="var(--mantine-color-orange-6)"
                            />
                        }
                    >
                        To assign ({unassignedJobs.length})
                    </Tabs.Tab>
                    <Tabs.Tab
                        value="uncompleted"
                        leftSection={
                            <IconChecklist
                                size={16}
                                color="var(--mantine-color-error-5)"
                            />
                        }
                    >
                        To complete ({uncompletedJobs.length})
                    </Tabs.Tab>
                    <Tabs.Tab
                        value="conflicts"
                        leftSection={
                            <IconAlertTriangle
                                size={16}
                                color="var(--mantine-color-red-7)"
                            />
                        }
                    >
                        Conflicts ({conflicts.length})
                    </Tabs.Tab>
                </Tabs.List>

                <Tabs.Panel value="unassigned" pt="md">
                    {unassignedJobs.length > 0 ? (
                        <Accordion chevron={null}>
                            {unassignedJobs.map((job) => (
                                <JobEvent
                                    key={job.event.id}
                                    mode="unassigned"
                                    event={job.event}
                                    nextEvent={job.nextEvent}
                                />
                            ))}
                        </Accordion>
                    ) : (
                        <Text size="sm" c="dimmed">
                            No bookings with unassigned tasks.
                        </Text>
                    )}
                </Tabs.Panel>

                <Tabs.Panel value="uncompleted" pt="md">
                    {uncompletedJobs.length > 0 ? (
                        <Accordion chevron={null}>
                            {uncompletedJobs.map((job) => (
                                <JobEvent
                                    key={job.event.id}
                                    mode="uncompleted"
                                    event={job.event}
                                    nextEvent={job.nextEvent}
                                />
                            ))}
                        </Accordion>
                    ) : (
                        <Text size="sm" c="dimmed">
                            No bookings with uncompleted tasks.
                        </Text>
                    )}
                </Tabs.Panel>

                <Tabs.Panel value="conflicts" pt="md">
                    {conflicts.length > 0 ? (
                        <Accordion chevron={null}>
                            {conflicts.map((conflict) => (
                                <ConflictAccordionItem
                                    key={conflict.id}
                                    conflict={conflict}
                                    onNavigateToDate={onNavigateToDate}
                                />
                            ))}
                        </Accordion>
                    ) : (
                        <Text size="sm" c="dimmed">
                            No conflicts detected.
                        </Text>
                    )}
                </Tabs.Panel>
            </Tabs>
        </Drawer>
    );
}

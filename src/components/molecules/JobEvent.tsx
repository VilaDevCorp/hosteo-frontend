import { Accordion, Text, Title } from '@mantine/core';
import { IconChecklist, IconClockEdit } from '@tabler/icons-react';
import {
    Event,
    EventSchedulerDto,
    eventSchedulerDtoToEventForAssignment,
    Task
} from '../../types/entities';
import { conf } from '../../../conf';
import dayjs from 'dayjs';
import { useAssignmentSchedulerWithContext } from '../../hooks/useAssignmentSchedulerWithContext';
import { JobAssignmentCard } from './JobAssignmentCard';
import { JobTaskCard } from './JobTaskCard';

export type JobMode = 'unassigned' | 'uncompleted';

export function JobEvent({
    mode,
    event,
    nextEvent
}: {
    mode: JobMode;
    event: EventSchedulerDto;
    nextEvent?: Event;
}) {
    const { onCreateAssignment } = useAssignmentSchedulerWithContext();

    const onCreateNewAssignment = (
        targetEvent: EventSchedulerDto,
        upcomingEvent: Event | undefined,
        task: Task
    ) => {
        const eventForAssignment = eventSchedulerDtoToEventForAssignment(
            targetEvent,
            upcomingEvent
        );
        if (!eventForAssignment) {
            return;
        }
        onCreateAssignment(eventForAssignment, task);
    };

    const isUncompleted = mode === 'uncompleted';

    return (
        <Accordion.Item
            key={event.id}
            value={event.id}
            styles={{ item: { padding: 0 } }}
        >
            <Accordion.Control>
                <div
                    style={{
                        position: 'relative',
                        height: '50px',
                        borderTopLeftRadius: '0.5rem',
                        borderTopRightRadius: '0.5rem',
                        backgroundImage: `url(${event.apartmentImageUrl ?? '/apartment_placeholder.svg'})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                    }}
                >
                    <div
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            display: 'flex',
                            padding: '0 .5rem',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            backgroundColor: 'rgba(255, 255, 255, 0.8)'
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                width: '100%',
                                alignItems: 'center',
                                height: '100%',
                                gap: '0.5rem'
                            }}
                        >
                            <Title
                                order={6}
                                style={{
                                    display: '-webkit-box',
                                    WebkitBoxOrient: 'vertical',
                                    WebkitLineClamp: 2,
                                    overflow: 'hidden'
                                }}
                                c="black"
                            >
                                {event.apartmentName ?? ''}
                            </Title>
                            <div
                                style={{
                                    display: 'flex',
                                    gap: '0.5rem',
                                    alignItems: 'center'
                                }}
                            >
                                <Text fw={'bold'} size="0.8rem">
                                    {dayjs
                                        .unix(event.endDate)
                                        .format(conf.dateTimeFormat)}
                                </Text>
                                <Accordion.Chevron />
                            </div>
                        </div>
                    </div>
                </div>

                <div
                    style={{
                        display: 'flex',
                        gap: '0.5rem',
                        padding: '.5rem .5rem',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            gap: '0.5rem',
                            alignItems: 'center'
                        }}
                    >
                        {isUncompleted ? (
                            <IconChecklist
                                size={22}
                                color="var(--mantine-color-error-5)"
                                style={{ flexShrink: 0 }}
                            />
                        ) : (
                            <IconClockEdit
                                size={22}
                                color="var(--mantine-color-orange-6)"
                                style={{ flexShrink: 0 }}
                            />
                        )}
                        <Text size="0.875rem" fw={'bold'} c={'dimmed'}>
                            {isUncompleted
                                ? 'Tasks to complete'
                                : 'Tasks to assign'}
                        </Text>
                    </div>
                    <Text size="0.9rem" lineClamp={1}>
                        {event.name}
                    </Text>
                </div>
            </Accordion.Control>
            <Accordion.Panel
                styles={{
                    content: {
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                        paddingTop: '0.5rem'
                    }
                }}
            >
                {isUncompleted
                    ? event.uncompletedAssignments.map((assignment) => (
                          <JobAssignmentCard
                              key={assignment.id}
                              assignment={assignment}
                          />
                      ))
                    : event.mandatoryUnassignedTasks.map((task) => (
                          <JobTaskCard
                              key={task.id}
                              task={task}
                              onCreateAssignment={(task: Task) =>
                                  onCreateNewAssignment(event, nextEvent, task)
                              }
                          />
                      ))}
            </Accordion.Panel>
        </Accordion.Item>
    );
}

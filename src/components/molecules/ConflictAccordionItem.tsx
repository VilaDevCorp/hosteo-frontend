import { Accordion, Text, Title } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { conf } from '../../../conf';
import { ConflictDto } from '../../types/entities';
import { CONFLICT_TYPE } from '../../types/enums';
import { useAssignmentSchedulerWithContext } from '../../hooks/useAssignmentSchedulerWithContext';
import { ConflictAssignmentCard } from './ConflictAssignmentCard';
import { OverlappingEventCard } from './OverlappingEventCard';
import { OverlappingAssignmentCard } from './OverlappingAssignmentCard';

export function ConflictAccordionItem({
    conflict,
    onNavigateToDate
}: {
    conflict: ConflictDto;
    onNavigateToDate?: (unixDate: number) => void;
}) {
    const { onUpdateAssignment } = useAssignmentSchedulerWithContext();
    const isOverlapping = conflict.type === CONFLICT_TYPE.OVERLAPPING;

    const apartmentName = conflict.apartment?.name ?? '';
    const apartmentImageUrl =
        conflict.apartment?.imageUrl ?? '/apartment_placeholder.svg';

    const newEventDateStr = conflict.conflictingEvent
        ? dayjs
              .unix(conflict.conflictingEvent.startDate)
              .format(conf.dateTimeFormat)
        : '';

    return (
        <Accordion.Item
            key={conflict.id}
            value={conflict.id}
            styles={{ item: { padding: 0 } }}
        >
            <Accordion.Control>
                <div
                    style={{
                        position: 'relative',
                        height: '50px',
                        borderTopLeftRadius: '0.5rem',
                        borderTopRightRadius: '0.5rem',
                        backgroundImage: `url(${apartmentImageUrl})`,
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
                                {isOverlapping
                                    ? `${apartmentName} overlapping`
                                    : apartmentName}
                            </Title>
                            <div
                                style={{
                                    display: 'flex',
                                    gap: '0.5rem',
                                    alignItems: 'center'
                                }}
                            >
                                {!isOverlapping && newEventDateStr && (
                                    <Text fw={'bold'} size="0.8rem">
                                        {newEventDateStr}
                                    </Text>
                                )}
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
                        <IconAlertTriangle
                            size={20}
                            color={
                                isOverlapping
                                    ? 'var(--mantine-color-error-5)'
                                    : 'var(--mantine-color-orange-6)'
                            }
                            style={{ flexShrink: 0 }}
                        />
                        <Text size="0.85rem" fw={'bold'} c={'dimmed'}>
                            {isOverlapping
                                ? `Overlapping (${(conflict.overlappedEvents?.length ?? 0) + (conflict.overlappedAssignments?.length ?? 0)})`
                                : `Tasks need to be rescheduled. New event will start at ${newEventDateStr}`}
                        </Text>
                    </div>
                </div>
            </Accordion.Control>

            <Accordion.Panel
                styles={{
                    content: {
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                        paddingTop: '0.5rem'
                    }
                }}
            >
                {isOverlapping ? (
                    <>
                        {(conflict.overlappedEvents ?? []).map((event) => (
                            <OverlappingEventCard
                                key={event.id}
                                event={event}
                                onNavigateToDate={onNavigateToDate}
                            />
                        ))}
                        {(conflict.overlappedAssignments ?? []).map(
                            (assignment) => (
                                <OverlappingAssignmentCard
                                    key={assignment.id}
                                    assignment={assignment}
                                    onNavigateToDate={onNavigateToDate}
                                />
                            )
                        )}
                    </>
                ) : (
                    (conflict.assignmentsToReschedule ?? []).map(
                        (assignment) => (
                            <ConflictAssignmentCard
                                key={assignment.id}
                                assignment={assignment}
                                conflictedEvent={conflict.conflictedEvent}
                                conflictingEvent={conflict.conflictingEvent}
                                onReschedule={onUpdateAssignment}
                            />
                        )
                    )
                )}
            </Accordion.Panel>
        </Accordion.Item>
    );
}

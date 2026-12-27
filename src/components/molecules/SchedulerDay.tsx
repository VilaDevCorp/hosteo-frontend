import dayjs from 'dayjs';
import { Text } from '@mantine/core';
import { SchedulerEventCard } from './SchedulerEventCard';
import { SchedulerItem } from '../../types/entities';
import { ConflictType } from '../../types/enums';
import { SchedulerAssignmentCard } from './SchedulerAssignmentCard';
import { IncompleteAssignmentCard } from './IncompleteAssignmentCard.tsx';

export function SchedulerDay({
    date,
    items,
    onClick,
    onPickCardTime,
    disabled,
    selectedEventIds,
    onEventClick,
    onEventManageTasks,
    onEventEdit,
    onEventDelete,
    selectedAssignmentIds,
    onAssignmentClick,
    onAssignmentEdit,
    onAssignmentDelete,
    relatedEventColors,
    relatedAssignmentColors,
    conflictedEventTypes,
    conflictedAssignmentTypes
}: {
    date: string;
    items: SchedulerItem[];
    onClick?: () => void;
    onPickCardTime?: (anchorUnix: number, position: 'before' | 'after') => void;
    disabled?: boolean;
    isSelected?: boolean;
    selectedEventIds?: Set<string>;
    onEventClick?: (eventId: string) => void;
    onEventManageTasks?: (eventId: string) => void;
    onEventEdit?: (eventId: string) => void;
    onEventDelete?: (eventId: string) => void;
    selectedAssignmentIds?: Set<string>;
    onAssignmentClick?: (assignmentId: string) => void;
    onAssignmentEdit?: (assignmentId: string) => void;
    onAssignmentDelete?: (assignmentId: string) => void;
    relatedEventColors?: Map<string, string>;
    relatedAssignmentColors?: Map<string, string>;
    conflictedEventTypes?: Map<string, ConflictType>;
    conflictedAssignmentTypes?: Map<string, ConflictType>;
}) {
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                height: '100%',
                maxHeight: '100%',
                flex: 1,
                justifyContent: 'center',
                minWidth: '170px',
                overflow: 'hidden',
                filter: disabled ? 'brightness(0.5)' : 'none',
                pointerEvents: disabled ? 'none' : 'auto',
                cursor:
                    disabled || onClick === undefined ? 'default' : 'pointer'
            }}
            onClick={onClick}
        >
            <div
                style={{
                    display: 'flex',
                    gap: '0.5rem',
                    justifyContent: 'center'
                }}
            >
                <Text
                    c="dimmed"
                    style={{
                        textTransform: 'uppercase'
                    }}
                >
                    {dayjs(date).format('dd')}
                </Text>
                <Text fw={'bold'}>{dayjs(date).format('DD')}</Text>
            </div>
            <div
                style={{
                    backgroundColor: 'var(--mantine-color-background-2)',
                    height: '100%',
                    padding: '0.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    overflow: 'auto',
                    borderRadius: 'var(--mantine-radius-md)'
                }}
                className={'thinScroll'}
            >
                {items.map((item) => {
                    if (item.type === 'event') {
                        const eventSchedulerDto = item.item;
                        return (
                            <SchedulerEventCard
                                key={`${eventSchedulerDto.id}-${item.isStart ? 'start' : 'end'}`}
                                item={eventSchedulerDto}
                                isStart={item.isStart}
                                disabled={onPickCardTime ? false : undefined}
                                isSelected={selectedEventIds?.has(
                                    eventSchedulerDto.id
                                )}
                                relationColor={relatedEventColors?.get(
                                    eventSchedulerDto.id
                                )}
                                conflictType={conflictedEventTypes?.get(
                                    eventSchedulerDto.id
                                )}
                                onClick={
                                    onPickCardTime
                                        ? () =>
                                              onPickCardTime(
                                                  item.isStart
                                                      ? eventSchedulerDto.startDate
                                                      : eventSchedulerDto.endDate,
                                                  item.isStart
                                                      ? 'before'
                                                      : 'after'
                                              )
                                        : onEventClick
                                          ? () =>
                                                onEventClick(
                                                    eventSchedulerDto.id
                                                )
                                          : undefined
                                }
                                onManageTasks={
                                    onEventManageTasks
                                        ? () =>
                                              onEventManageTasks(
                                                  eventSchedulerDto.id
                                              )
                                        : undefined
                                }
                                onEdit={
                                    onEventEdit
                                        ? () =>
                                              onEventEdit(eventSchedulerDto.id)
                                        : undefined
                                }
                                onDelete={
                                    onEventDelete
                                        ? () =>
                                              onEventDelete(
                                                  eventSchedulerDto.id
                                              )
                                        : undefined
                                }
                            />
                        );
                    }
                    if (item.type === 'assignment') {
                        const assignment = item.item;
                        return (
                            <SchedulerAssignmentCard
                                key={assignment.id}
                                item={assignment}
                                disabled={onPickCardTime ? false : undefined}
                                onClick={
                                    onPickCardTime
                                        ? () =>
                                              onPickCardTime(
                                                  assignment.endDate,
                                                  'after'
                                              )
                                        : onAssignmentClick
                                          ? () =>
                                                onAssignmentClick(assignment.id)
                                          : undefined
                                }
                                isSelected={selectedAssignmentIds?.has(
                                    assignment.id
                                )}
                                relationColor={relatedAssignmentColors?.get(
                                    assignment.id
                                )}
                                conflictType={conflictedAssignmentTypes?.get(
                                    assignment.id
                                )}
                                onEdit={
                                    onAssignmentEdit
                                        ? () => onAssignmentEdit(assignment.id)
                                        : undefined
                                }
                                onDelete={
                                    onAssignmentDelete
                                        ? () =>
                                              onAssignmentDelete(assignment.id)
                                        : undefined
                                }
                            />
                        );
                    }
                    const incompleteAssignment = item.item;
                    return (
                        <IncompleteAssignmentCard
                            key={'incomplete_assignment'}
                            assignment={incompleteAssignment}
                        />
                    );
                })}
            </div>
        </div>
    );
}

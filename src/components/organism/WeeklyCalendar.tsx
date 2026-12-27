import dayjs from 'dayjs';
import { SchedulerDay } from '../molecules/SchedulerDay';
import { conf } from '../../../conf';
import {
    AssignmentInfoForScheduler,
    ConflictDto,
    SchedulerInfo
} from '../../types/entities';
import { CONFLICT_TYPE, ConflictType } from '../../types/enums';
import { useQuery } from '@tanstack/react-query';
import {
    getAssignmentDateBounds,
    groupItemsByDate
} from '../../utils/utilFunctions';
import { useApi } from '../../hooks/useApi';
import { SetStateAction, useEffect, useMemo } from 'react';
import { useError } from '../../hooks/useError';
import { AssignmentFormFields } from '../../types/forms';

const RELATION_COLORS = [
    'var(--mantine-color-blue-6)',
    'var(--mantine-color-violet-6)',
    'var(--mantine-color-orange-6)',
    'var(--mantine-color-cyan-6)',
    'var(--mantine-color-grape-6)',
    'var(--mantine-color-indigo-6)',
    'var(--mantine-color-pink-6)',
    'var(--mantine-color-yellow-7)'
];

interface WeeklyCalendarProps {
    startOfWeek: string;
    apartmentSearchKey: string;
    selectedEventIds?: Set<string>;
    onSelectEvent?: (eventId: string) => void;
    onManageEventTasks?: (eventId: string) => void;
    onEditEvent?: (eventId: string) => void;
    onDeleteEvent?: (eventId: string) => void;
    selectedAssignmentIds?: Set<string>;
    onSelectAssignment?: (assignmentId: string) => void;
    onEditAssignment?: (assignmentId: string) => void;
    onDeleteAssignment?: (assignmentId: string) => void;
    assignmentBeingModified?: AssignmentInfoForScheduler;
    setFormFields?: React.Dispatch<SetStateAction<AssignmentFormFields>>;
}

export function WeeklyCalendar(props: WeeklyCalendarProps) {
    const {
        startOfWeek,
        apartmentSearchKey,
        selectedEventIds,
        onSelectEvent,
        onManageEventTasks,
        onEditEvent,
        onDeleteEvent,
        selectedAssignmentIds,
        onSelectAssignment,
        onEditAssignment,
        onDeleteAssignment,
        assignmentBeingModified,
        setFormFields
    } = props;

    const { searchSchedulerData } = useApi();

    const { handleError } = useError();

    const {
        data: schedulerInfo,
        isError,
        error
    } = useQuery<SchedulerInfo>({
        queryKey: ['schedulerInfo', startOfWeek],
        queryFn: async () => {
            return await searchSchedulerData(startOfWeek);
        },
        refetchOnWindowFocus: true,
        refetchOnReconnect: false,
        retry: false,
        enabled: !!startOfWeek,
        select: (schedulerInfo) => {
            return {
                events: schedulerInfo.events.filter((event) =>
                    event.apartmentName
                        .toLowerCase()
                        .includes(apartmentSearchKey.toLowerCase())
                ),
                assignments: schedulerInfo.assignments.filter((assignment) =>
                    assignment.task.apartment.name
                        .toLowerCase()
                        .includes(apartmentSearchKey.toLowerCase())
                )
            };
        }
    });

    const { data: conflicts } = useQuery<ConflictDto[]>({
        queryKey: ['schedulerInfo', 'conflicts'],
        enabled: false
    });

    const { conflictedEventTypes, conflictedAssignmentTypes } = useMemo(() => {
        const eventTypes = new Map<string, ConflictType>();
        const assignmentTypes = new Map<string, ConflictType>();

        conflicts?.forEach((conflict) => {
            if (conflict.type === CONFLICT_TYPE.OVERLAPPING) {
                conflict.overlappedEvents?.forEach((e) => {
                    eventTypes.set(e.id, CONFLICT_TYPE.OVERLAPPING);
                });
            } else if (
                conflict.type === CONFLICT_TYPE.NO_SOON_ENOUGH_CLEANING
            ) {
                conflict.assignmentsToReschedule?.forEach((a) => {
                    assignmentTypes.set(
                        a.id,
                        CONFLICT_TYPE.NO_SOON_ENOUGH_CLEANING
                    );
                });
            }
        });

        return {
            conflictedEventTypes: eventTypes,
            conflictedAssignmentTypes: assignmentTypes
        };
    }, [conflicts]);

    const schedulerItemsByDate = useMemo(
        () =>
            groupItemsByDate(
                startOfWeek,
                schedulerInfo?.events,
                schedulerInfo?.assignments,
                assignmentBeingModified
            ),
        [startOfWeek, schedulerInfo, assignmentBeingModified]
    );

    const { relatedEventColors, relatedAssignmentColors } = useMemo(() => {
        const relatedEventColors = new Map<string, string>();
        const relatedAssignmentColors = new Map<string, string>();
        let colorIndex = 0;

        const nextColor = () => {
            const color = RELATION_COLORS[colorIndex % RELATION_COLORS.length];
            colorIndex++;
            return color;
        };

        const assignEventColor = (eventId?: string) => {
            if (!eventId) return undefined;
            if (!relatedEventColors.has(eventId)) {
                relatedEventColors.set(eventId, nextColor());
            }
            return relatedEventColors.get(eventId);
        };

        if (selectedEventIds && selectedEventIds.size > 0) {
            selectedEventIds.forEach((eventId) => assignEventColor(eventId));
        }

        if (
            selectedAssignmentIds &&
            selectedAssignmentIds.size > 0 &&
            schedulerInfo?.assignments
        ) {
            const assignmentById = new Map(
                schedulerInfo.assignments.map((a) => [a.id, a])
            );
            selectedAssignmentIds.forEach((assignmentId) => {
                const assignment = assignmentById.get(assignmentId);
                const eventId = assignment?.event?.id;
                if (eventId) {
                    assignEventColor(eventId);
                } else {
                    relatedAssignmentColors.set(assignmentId, nextColor());
                }
            });
        }

        // Map every assignment that belongs to a highlighted event to its event color.
        schedulerInfo?.assignments.forEach((assignment) => {
            const eventId = assignment.event?.id;
            if (eventId && relatedEventColors.has(eventId)) {
                relatedAssignmentColors.set(
                    assignment.id,
                    relatedEventColors.get(eventId)!
                );
            }
        });

        return {
            relatedEventColors,
            relatedAssignmentColors
        };
    }, [selectedEventIds, selectedAssignmentIds, schedulerInfo?.assignments]);

    useEffect(() => {
        if (isError) {
            handleError(error);
        }
    }, [isError, error]);

    const getDisabledDates = (date: string): boolean => {
        if (!assignmentBeingModified) return false;
        const { firstDate, lastDate } = getAssignmentDateBounds(
            assignmentBeingModified.event
        );
        if (firstDate && dayjs(date).isBefore(firstDate, 'day')) {
            return true;
        }
        if (lastDate && dayjs(date).isAfter(lastDate, 'day')) {
            return true;
        }
        return false;
    };

    const taskDuration = assignmentBeingModified?.task?.duration ?? 0;

    const onSelectDay = (value: string) => {
        if (!setFormFields) return;
        const newStartDate = dayjs(value)
            .hour(conf.defaultAssignmentStartTime.hour)
            .minute(conf.defaultAssignmentStartTime.minute)
            .second(0);
        const newEndDate = newStartDate.add(taskDuration, 'minute');

        setFormFields((prev) => ({
            ...prev,
            startDate: newStartDate.isValid()
                ? newStartDate.format(conf.dateInputFormat)
                : '',
            endDate: newEndDate.isValid()
                ? newEndDate.format(conf.dateInputFormat)
                : ''
        }));
    };

    const onPickCardTime = (
        anchorUnix: number,
        position: 'before' | 'after'
    ) => {
        if (!setFormFields) return;
        const anchor = dayjs.unix(anchorUnix);
        const newStartDate =
            position === 'before'
                ? anchor.subtract(taskDuration, 'minute')
                : anchor;
        const newEndDate =
            position === 'before'
                ? anchor
                : anchor.add(taskDuration, 'minute');

        setFormFields((prev) => ({
            ...prev,
            startDate: newStartDate.isValid()
                ? newStartDate.format(conf.dateInputFormat)
                : '',
            endDate: newEndDate.isValid()
                ? newEndDate.format(conf.dateInputFormat)
                : ''
        }));
    };

    return (
        <div
            className="thinScroll"
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                gap: '1rem',
                overflowX: 'auto'
            }}
        >
            {Array.from({ length: 7 }).map((_, index) => {
                const date = dayjs(startOfWeek).add(index, 'day');
                return (
                    <SchedulerDay
                        key={index}
                        date={dayjs(startOfWeek)
                            .add(index, 'day')
                            .toISOString()}
                        items={
                            schedulerItemsByDate?.get(
                                date.format(conf.dateUrlFormat)
                            ) || []
                        }
                        disabled={getDisabledDates(date.toISOString())}
                        selectedEventIds={selectedEventIds}
                        onEventClick={onSelectEvent}
                        onEventManageTasks={onManageEventTasks}
                        onEventEdit={onEditEvent}
                        onEventDelete={onDeleteEvent}
                        selectedAssignmentIds={selectedAssignmentIds}
                        onAssignmentClick={onSelectAssignment}
                        onAssignmentEdit={onEditAssignment}
                        onAssignmentDelete={onDeleteAssignment}
                        relatedEventColors={relatedEventColors}
                        relatedAssignmentColors={relatedAssignmentColors}
                        conflictedEventTypes={conflictedEventTypes}
                        conflictedAssignmentTypes={conflictedAssignmentTypes}
                        onClick={
                            setFormFields
                                ? () => onSelectDay(date.toISOString())
                                : undefined
                        }
                        onPickCardTime={
                            setFormFields ? onPickCardTime : undefined
                        }
                    />
                );
            })}
        </div>
    );
}

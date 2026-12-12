import dayjs from 'dayjs';
import { SchedulerDay } from '../molecules/SchedulerDay';
import { conf } from '../../../conf';
import {
    AlertsInfo,
    AssignmentInfoForScheduler,
    SchedulerInfo
} from '../../types/entities';
import { useQuery } from '@tanstack/react-query';
import {
    getAssignmentDateBounds,
    groupItemsByDateAndAddAlerts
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
        onEditEvent,
        onDeleteEvent,
        selectedAssignmentIds,
        onSelectAssignment,
        onEditAssignment,
        onDeleteAssignment,
        assignmentBeingModified,
        setFormFields
    } = props;

    const { searchSchedulerData, getAlertsInfo } = useApi();

    const { handleError } = useError();

    const { data: alertsInfo } = useQuery<AlertsInfo>({
        queryKey: ['schedulerInfo', 'alerts'],
        queryFn: async () => {
            return await getAlertsInfo();
        }
    });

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

    const schedulerItemsByDate = useMemo(
        () =>
            groupItemsByDateAndAddAlerts(
                startOfWeek,
                schedulerInfo?.events,
                schedulerInfo?.assignments,
                alertsInfo?.alerts,
                assignmentBeingModified
            ),
        [startOfWeek, schedulerInfo, assignmentBeingModified, alertsInfo]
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
    }, [
        selectedEventIds,
        selectedAssignmentIds,
        schedulerInfo?.assignments
    ]);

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

    const onChangeDate = (value: string) => {
        setFormFields &&
            setFormFields((prev) => {
                const prevStartDate = dayjs(prev.startDate);
                const prevEndDate = dayjs(prev.endDate);
                let newStartDate = dayjs(value);
                let newEndDate = dayjs(value);

                if (newStartDate.isValid()) {
                    if (prevStartDate.isValid()) {
                        newStartDate = newStartDate
                            .hour(prevStartDate.hour())
                            .minute(prevStartDate.minute());
                    }
                }

                if (newEndDate.isValid()) {
                    if (prevEndDate.isValid()) {
                        newEndDate = newEndDate
                            .hour(prevEndDate.hour())
                            .minute(prevEndDate.minute());
                    }
                }

                if (newEndDate.isBefore(newStartDate)) {
                    newEndDate = newEndDate.add(1, 'day');
                }

                return {
                    ...prev,
                    startDate: newStartDate.isValid()
                        ? newStartDate.format(conf.dateInputFormat)
                        : '',
                    endDate: newEndDate.isValid()
                        ? newEndDate.format(conf.dateInputFormat)
                        : ''
                };
            });
    };

    return (
        <div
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
                        onEventEdit={onEditEvent}
                        onEventDelete={onDeleteEvent}
                        selectedAssignmentIds={selectedAssignmentIds}
                        onAssignmentClick={onSelectAssignment}
                        onAssignmentEdit={onEditAssignment}
                        onAssignmentDelete={onDeleteAssignment}
                        relatedEventColors={relatedEventColors}
                        relatedAssignmentColors={relatedAssignmentColors}
                        onClick={() => onChangeDate(date.toISOString())}
                    />
                );
            })}
        </div>
    );
}

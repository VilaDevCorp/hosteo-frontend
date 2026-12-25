import { Skeleton, Stack } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { EventWithAssignments } from '../../types/entities';
import { useCrud } from '../../hooks/useCrud';
import { useError } from '../../hooks/useError';
import { Modal } from '../molecules/Modal';
import { TaskManager } from '../organism/TaskManager';
import { conf } from '../../../conf';
import dayjs from 'dayjs';

interface EventTasksModalProps {
    eventId?: string;
    opened: boolean;
    onClose: () => void;
}

export function EventTasksModal({
    eventId,
    opened,
    onClose
}: EventTasksModalProps) {
    const { get } = useCrud<EventWithAssignments>('event');
    const { handleError } = useError();

    const {
        data: event,
        isLoading,
        isError,
        error
    } = useQuery<EventWithAssignments>({
        queryKey: ['event', eventId],
        queryFn: () => get(eventId!),
        enabled: opened && !!eventId
    });

    useEffect(() => {
        if (isError) {
            handleError(error);
        }
    }, [isError, error]);

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={`${event?.apartment.name}   ${dayjs.unix(event?.startDate ?? 0).format(conf.dateFormat)} - ${dayjs.unix(event?.endDate ?? 0).format(conf.dateFormat)} `}
            size="lg"
        >
            {isLoading ? (
                <Stack gap="lg">
                    <Skeleton height={80} />
                    <Skeleton height={80} />
                    <Skeleton height={80} />
                </Stack>
            ) : event ? (
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        maxHeight: '70vh',
                        height: '100%'
                    }}
                >
                    <TaskManager event={event} />
                </div>
            ) : (
                <></>
            )}
        </Modal>
    );
}

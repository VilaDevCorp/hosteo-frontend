import { ReactNode, useState } from 'react';
import { AssignmentScheduler } from '../components/organism/AssignmentScheduler';
import { useQuery } from '@tanstack/react-query';
import {
    AssignmentWithNextEventDto,
    EventForAssignment,
    eventToEventForAssignment,
    Task
} from '../types/entities';
import { useCrud } from './useCrud';
import { Modal } from '@mantine/core';
import { Z_INDEX } from '../utils/zIndex';
import { EventAndTaskInfo } from '../components/molecules/EventAndTaskInfo';

export interface IUseAssignmentScheduler {
    onCreateAssignment: (event: EventForAssignment, task: Task) => void;
    onUpdateAssignment: (assignmentId: string) => void;
    modalComponent: ReactNode;
}

export const useAssignmentScheduler = (): IUseAssignmentScheduler => {
    const [assignmentId, setAssignmentId] = useState<string | undefined>();
    const [event, setEvent] = useState<EventForAssignment | undefined>();
    const [task, setTask] = useState<Task | undefined>();
    const [opened, setOpened] = useState<boolean>(false);

    const { get } = useCrud<AssignmentWithNextEventDto>('assignment');

    const { data: assignment, isFetching: isLoadingAssignment } =
        useQuery<AssignmentWithNextEventDto>({
            queryKey: ['assignment', assignmentId],
            queryFn: async () => await get(assignmentId!),
            enabled: !!assignmentId
        });

    const onUpdateAssignment = (assignmentId: string) => {
        setAssignmentId(assignmentId);
        setOpened(true);
    };

    const onCreateAssignment = (event: EventForAssignment, task: Task) => {
        setEvent(event);
        setTask(task);
        setOpened(true);
    };

    const onClose = () => {
        setOpened(false);
        setAssignmentId(undefined);
        setEvent(undefined);
        setTask(undefined);
    };

    const modalComponent = (
        <Modal
            opened={opened}
            onClose={onClose}
            title={
                <EventAndTaskInfo
                    task={assignment?.task || task}
                    apartmentName={
                        assignment?.event?.apartment?.name ||
                        event?.apartmentName
                    }
                />
            }
            withCloseButton
            size={'xl'}
            zIndex={Z_INDEX.schedulerModal}
            styles={{
                content: {
                    maxWidth: '90rem',
                    height: '100%',
                    flex: 1
                },
                body: {
                    display: 'flex',
                    gap: '1rem',
                    flexDirection: 'column'
                }
            }}
            closeOnEscape={false}
            onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape') {
                    onClose();
                }
            }}
        >
            {isLoadingAssignment ? (
                <>{'Loading...'}</>
            ) : (
                <AssignmentScheduler
                    assignment={assignment}
                    event={
                        assignment
                            ? eventToEventForAssignment(
                                  assignment.event,
                                  assignment.nextEvent
                              )
                            : event
                    }
                    task={task}
                    onClose={onClose}
                />
            )}
        </Modal>
    );

    return { modalComponent, onCreateAssignment, onUpdateAssignment };
};

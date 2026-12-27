import { useMutation } from '@tanstack/react-query';
import {
    eventToEventForAssignment,
    EventWithAssignments
} from '../../types/entities';
import { ASSIGNMENT_STATE, TASK_TYPE } from '../../types/enums';
import { TaskWithAssigmentCard } from '../molecules/TaskWithAssigmentCard';
import { useReactQuery } from '../../hooks/useReactQuery';
import { useCrud } from '../../hooks/useCrud';
import { useConfirmModalWithContext } from '../../hooks/useConfirmModalWithContext';
import {
    showNotificationError,
    showNotificationSuccess
} from '../../utils/notifUtils';
import { useAssignmentSchedulerWithContext } from '../../hooks/useAssignmentSchedulerWithContext';
import { useError } from '../../hooks/useError';
import { useApi } from '../../hooks/useApi';
import { getErrorMessage } from '../../utils/errorMessages';

export function TaskManager({ event }: { event: EventWithAssignments }) {
    const { openModal } = useConfirmModalWithContext();
    const { remove: removeAssignment } = useCrud('assignment');
    const { assignmentBulkStateUpdate } = useApi();
    const { queryClient } = useReactQuery();
    const { handleError } = useError();
    const { onCreateAssignment, onUpdateAssignment } =
        useAssignmentSchedulerWithContext();

    const invalidateQueries = () => {
        queryClient.invalidateQueries({ queryKey: ['events'] });
        queryClient.invalidateQueries({ queryKey: ['event'] });
        queryClient.invalidateQueries({ queryKey: ['apartments'] });
        queryClient.invalidateQueries({ queryKey: ['apartment'] });
        queryClient.invalidateQueries({ queryKey: ['schedulerInfo'] });
    };

    const deleteAssignment = async (id: string) => {
        await removeAssignment(id);
    };

    const { mutateAsync: deleteAssignmentMutation } = useMutation({
        mutationFn: deleteAssignment,
        onSuccess: () => {
            invalidateQueries();
            showNotificationSuccess('Assignment deleted');
        },
        onError: handleError
    });

    const completeAssignment = async (id: string) => {
        return assignmentBulkStateUpdate([id], ASSIGNMENT_STATE.FINISHED);
    };

    const { mutate: completeAssignmentMutation } = useMutation({
        mutationFn: completeAssignment,
        onSuccess: ({ errors }) => {
            invalidateQueries();
            if (errors.length > 0) {
                showNotificationError(
                    getErrorMessage(errors[0].error) ?? errors[0].error
                );
            } else {
                showNotificationSuccess('Assignment completed');
            }
        },
        onError: handleError
    });

    const openDeleteModal = (id: string) =>
        openModal({
            title: 'Delete assignment',
            message:
                'Are you sure you want to delete this assignment? This action cannot be undone',
            color: 'red',
            onConfirm: () => deleteAssignmentMutation(id)
        });

    const assignedMandatory = event.assignments.filter(
        (assignment) => assignment.task.type === TASK_TYPE.MANDATORY
    );
    const assignedOptional = event.assignments.filter(
        (assignment) => assignment.task.type !== TASK_TYPE.MANDATORY
    );

    const assignedTaskIds = new Set(
        event.assignments.map((assignment) => assignment.task.id)
    );
    const unassignedTasks = (event.apartment?.tasks ?? []).filter(
        (task) => !assignedTaskIds.has(task.id)
    );
    const unassignedMandatory = unassignedTasks.filter(
        (task) => task.type === TASK_TYPE.MANDATORY
    );
    const unassignedOptional = unassignedTasks.filter(
        (task) => task.type !== TASK_TYPE.MANDATORY
    );

    const orderedAssigned = [...assignedMandatory, ...assignedOptional];
    const orderedUnassigned = [...unassignedMandatory, ...unassignedOptional];

    return (
        <div
            style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '1rem',
                width: '100%',
                overflowY: 'auto',
                height: '100%',
                paddingRight: '0.4rem'
            }}
        >
            {orderedAssigned.map((assignment) => (
                <TaskWithAssigmentCard
                    key={assignment.id}
                    task={assignment.task}
                    assignment={assignment}
                    onAssign={() => {
                        onUpdateAssignment(assignment.id);
                    }}
                    onComplete={() => completeAssignmentMutation(assignment.id)}
                    onDelete={() => openDeleteModal(assignment.id)}
                />
            ))}
            {orderedUnassigned.map((task) => (
                <TaskWithAssigmentCard
                    key={task.id}
                    task={task}
                    onAssign={() => {
                        onCreateAssignment(
                            eventToEventForAssignment(event, event.nextEvent),
                            task
                        );
                    }}
                />
            ))}
        </div>
    );
}

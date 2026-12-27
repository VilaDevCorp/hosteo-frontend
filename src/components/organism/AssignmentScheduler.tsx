import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useAuth } from '../../hooks/useAuth';
import { useError } from '../../hooks/useError';
import {
    clearLastWorkerId,
    getLastWorkerId,
    setLastWorkerId
} from '../../utils/lastWorkerStorage';
import {
    Assignment,
    AssignmentWithNextEventDto,
    EventForAssignment,
    Task,
    Worker
} from '../../types/entities';
import {
    getFirstAssignableDate,
    getStartOfWeek
} from '../../utils/utilFunctions';
import { SchedulerDatePicker } from '../molecules/SchedulerDatePicker';
import { Button, Select, Switch } from '@mantine/core';
import { SelectWorkerModal } from '../modals/SelectWorkerModal';
import { SchedulerAssignWorker } from '../molecules/SchedulerAssignWorker';
import {
    AssignmentFormFields,
    assignmentToForm,
    eventAndTaskToAssignmentForm,
    formFieldsToCreateAssignmentForm,
    formFieldsToUpdateAssignmentForm
} from '../../types/forms';
import { showNotificationSuccess } from '../../utils/notifUtils';
import { useReactQuery } from '../../hooks/useReactQuery';
import { useCrud } from '../../hooks/useCrud';
import { notEmptyValidator, useValidator } from '../../hooks/useValidator';
import { AssignmentTimePicker } from '../atoms/AssignmentTimePicker.tsx';
import { ASSIGNMENT_STATE, AssignmentState } from '../../types/enums.ts';
import { AssignmentStateBadge } from '../atoms/AssignmentStateBadge.tsx';
import { WeeklyCalendar } from './WeeklyCalendar.tsx';

export function AssignmentScheduler({
    onClose,
    assignment,
    event,
    task
}: {
    onClose: () => void;
    assignment?: AssignmentWithNextEventDto;
    event?: EventForAssignment;
    task?: Task;
}) {
    const { user } = useAuth();
    const { queryClient } = useReactQuery();
    const { create, update } = useCrud<Assignment>('assignment');
    const { get: getWorker } = useCrud<Worker>('worker');
    const { handleError } = useError();
    const [selectWorkerModalOpened, setSelectWorkerModalOpened] =
        useState<boolean>(false);

    const [selectedWorker, setSelectedWorker] = useState<Worker | undefined>(
        assignment?.worker
    );
    const userPickedWorkerRef = useRef<boolean>(false);

    const [formFields, setFormFields] = useState<AssignmentFormFields>(
        assignment
            ? assignmentToForm(assignment)
            : event && task
              ? eventAndTaskToAssignmentForm(event, task)
              : ({} as AssignmentFormFields)
    );
    const apartmentName =
        event?.apartmentName || assignment?.event.apartment.name;

    const [apartmentSearchKey, setApartmentSearchKey] = useState<string>(
        apartmentName || ''
    );

    const userKey = user?.id || user?.username;
    const isCreateMode = !assignment;
    const storedWorkerId = isCreateMode ? getLastWorkerId(userKey) : null;

    const { data: lastWorker, isError: isLastWorkerError } = useQuery<Worker>({
        queryKey: ['worker', storedWorkerId],
        queryFn: () => getWorker(storedWorkerId!),
        enabled: isCreateMode && !!storedWorkerId,
        retry: false,
        refetchOnWindowFocus: false
    });

    useLayoutEffect(() => {
        if (assignment) {
            setSelectedWorker(assignment.worker);
        }
    }, [assignment]);

    useEffect(() => {
        if (!isCreateMode || !storedWorkerId) return;

        if (isLastWorkerError) {
            clearLastWorkerId(userKey);
            return;
        }

        if (lastWorker) {
            if (!lastWorker.visible) {
                clearLastWorkerId(userKey);
                return;
            }
            if (!userPickedWorkerRef.current) {
                setSelectedWorker(lastWorker);
                setFormFields((prev) => ({
                    ...prev,
                    workerId: lastWorker.id
                }));
            }
        }
    }, [isCreateMode, storedWorkerId, lastWorker, isLastWorkerError, userKey]);

    const [startOfWeek, setStartOfWeek] = useState<string>(() =>
        getStartOfWeek(
            getFirstAssignableDate({
                assignmentStartDate: assignment?.startDate,
                event
            }).toISOString()
        )
    );

    const {
        dirty: startDateDirty,
        error: startDateError,
        message: startDateMessage,
        validate: startDateValidate
    } = useValidator(formFields.startDate || '', [notEmptyValidator]);
    const {
        dirty: endDateDirty,
        error: endDateError,
        message: endDateMessage,
        validate: endDateValidate
    } = useValidator(formFields.endDate || '', [notEmptyValidator]);

    const {
        dirty: stateDirty,
        activateDirty: setDirtyState,
        error: stateError,
        validate: stateValidate,
        message: stateMessage
    } = useValidator(formFields.state, [notEmptyValidator]);

    const {
        dirty: workerDirty,
        error: workerError,
        validate: workerValidate
    } = useValidator(formFields.workerId || '', [notEmptyValidator]);

    const invalidateQueries = () => {
        queryClient.invalidateQueries({ queryKey: ['events'] });
        queryClient.invalidateQueries({ queryKey: ['event'] });
        queryClient.invalidateQueries({ queryKey: ['schedulerInfo'] });
        queryClient.invalidateQueries({ queryKey: ['apartments'] });
        queryClient.invalidateQueries({ queryKey: ['apartment'] });
    };

    const createAssignment = async () => {
        if (!formFields.taskId) return;
        await create(formFieldsToCreateAssignmentForm(formFields));
    };

    const { mutate: createAssignmentMutation, isPending: isLoadingCreate } =
        useMutation({
            mutationFn: createAssignment,
            onSuccess: () => {
                if (formFields.workerId) {
                    setLastWorkerId(userKey, formFields.workerId);
                }
                invalidateQueries();
                showNotificationSuccess('Assignment created');
                onClose?.();
            },
            onError: handleError
        });

    const updateAssignment = async () => {
        await update(formFieldsToUpdateAssignmentForm(formFields));
    };

    const { mutate: updateAssignmentMutation, isPending: isLoadingUpdate } =
        useMutation({
            mutationFn: updateAssignment,
            onSuccess: () => {
                if (formFields.workerId) {
                    setLastWorkerId(userKey, formFields.workerId);
                }
                invalidateQueries();
                showNotificationSuccess('Assignment updated');
                onClose?.();
            },
            onError: handleError
        });

    const onSubmit = () => {
        const isStartDateValid = startDateValidate();
        const isEndDateValid = endDateValidate();
        const isStateValid = stateValidate();
        const isWorkerValid = workerValidate();
        if (
            !isStartDateValid ||
            !isEndDateValid ||
            !isStateValid ||
            !isWorkerValid
        )
            return;

        if (formFields.id) {
            updateAssignmentMutation();
        } else {
            createAssignmentMutation();
        }
    };

    const disabledButton = isLoadingCreate || isLoadingUpdate;

    return (
        <>
            <div
                onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                        e.stopPropagation();
                        onClose();
                    }
                    if (e.key === 'Enter') {
                        e.stopPropagation();
                        onSubmit();
                    }
                }}
                style={{
                    display: 'flex',
                    gap: '1rem',
                    justifyContent: 'space-between'
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2rem'
                    }}
                >
                    <div style={{ display: 'flex', gap: '2rem' }}>
                        <SchedulerAssignWorker
                            assignedWorker={selectedWorker}
                            setSelectWorkerModalOpened={
                                setSelectWorkerModalOpened
                            }
                            error={
                                workerError && workerDirty
                                    ? 'Worker is required'
                                    : undefined
                            }
                        />
                        <Select
                            value={formFields.state}
                            onChange={(val) => {
                                setFormFields({
                                    ...formFields,
                                    state: val as AssignmentState
                                });
                                setDirtyState();
                            }}
                            data={Object.values(ASSIGNMENT_STATE)}
                            renderOption={(option) => (
                                <AssignmentStateBadge
                                    state={
                                        option.option.value as AssignmentState
                                    }
                                />
                            )}
                            error={
                                stateError && stateDirty
                                    ? stateMessage
                                    : undefined
                            }
                            allowDeselect={false}
                            style={{ maxWidth: '10rem' }}
                        />
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            gap: '2rem',
                            alignItems: 'center'
                        }}
                    >
                        <SchedulerDatePicker
                            date={startOfWeek}
                            setDate={setStartOfWeek}
                        />
                        <Switch
                            label="Only this apartment"
                            labelPosition="right"
                            checked={apartmentSearchKey === apartmentName}
                            onChange={() => {
                                if (apartmentSearchKey) {
                                    setApartmentSearchKey('');
                                } else {
                                    setApartmentSearchKey(apartmentName!);
                                }
                            }}
                        />
                    </div>
                </div>

                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexDirection: 'column',
                        gap: '1rem',
                        justifyContent: 'space-between'
                    }}
                >
                    <AssignmentTimePicker
                        formFields={formFields}
                        setFormFields={setFormFields}
                        duration={
                            assignment?.task?.duration || task?.duration || 0
                        }
                        startDateError={
                            startDateError && startDateDirty
                                ? startDateMessage
                                : undefined
                        }
                        endDateError={
                            endDateError && endDateDirty
                                ? endDateMessage
                                : undefined
                        }
                    />
                </div>
            </div>
            <WeeklyCalendar
                startOfWeek={startOfWeek}
                assignmentBeingModified={{
                    id: formFields?.id,
                    startDate: formFields?.startDate,
                    endDate: formFields?.endDate,
                    worker: selectedWorker,
                    state: formFields?.state,
                    apartment: assignment?.event.apartment,
                    task: assignment?.task || task,
                    event
                }}
                setFormFields={setFormFields}
                apartmentSearchKey={apartmentSearchKey}
            />
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '1rem'
                }}
            >
                <Button variant="outline" onClick={onClose}>
                    Cancel
                </Button>
                <Button
                    variant="filled"
                    onClick={onSubmit}
                    disabled={disabledButton}
                    loading={isLoadingCreate || isLoadingUpdate}
                >
                    {formFields?.id ? 'Update' : 'Create'}
                </Button>
            </div>

            <SelectWorkerModal
                opened={selectWorkerModalOpened}
                onClose={() => setSelectWorkerModalOpened(false)}
                onSelect={(worker) => {
                    userPickedWorkerRef.current = true;
                    setFormFields((prev) => {
                        return {
                            ...prev,
                            workerId: worker.id
                        };
                    });
                    setSelectedWorker(worker);
                    setSelectWorkerModalOpened(false);
                }}
            />
        </>
    );
}

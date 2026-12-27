import { Worker } from '../../types/entities';
import { ActionIcon, Button, Text } from '@mantine/core';
import { Flag } from '../atoms/Flag';
import { IconAlertCircle, IconEdit } from '@tabler/icons-react';

export function SchedulerAssignWorker({
    assignedWorker,
    setSelectWorkerModalOpened,
    error
}: {
    assignedWorker: Worker | undefined;
    setSelectWorkerModalOpened: (opened: boolean) => void;
    error?: string;
}) {
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
                width: '100%',
                maxWidth: '10rem'
            }}
        >
            {assignedWorker ? (
                <span
                    style={{
                        display: 'flex',
                        gap: '0.5rem',
                        alignItems: 'center'
                    }}
                >
                    <ActionIcon
                        size={'sm'}
                        variant={'transparent'}
                        mr={'0.25rem'}
                        onClick={() => setSelectWorkerModalOpened(true)}
                    >
                        <IconEdit />
                    </ActionIcon>
                    <Text
                        lineClamp={1}
                        maw={'10rem'}
                        style={{ whiteSpace: 'nowrap' }}
                    >
                        {assignedWorker?.name}
                    </Text>
                    <Flag country={assignedWorker?.language} />
                </span>
            ) : (
                <>
                    <Button
                        variant={'filled'}
                        color={error ? 'red' : undefined}
                        fullWidth
                        onClick={() => setSelectWorkerModalOpened(true)}
                    >
                        {'Select worker'}
                    </Button>
                    {error && (
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                color: 'var(--mantine-color-red-6)'
                            }}
                        >
                            <IconAlertCircle
                                size={14}
                                style={{ flexShrink: 0 }}
                            />
                            <Text size="xs" c="red">
                                {error}
                            </Text>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

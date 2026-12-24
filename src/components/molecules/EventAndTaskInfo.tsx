import { Text, Title } from '@mantine/core';
import { TaskCategoryBadge } from '../atoms/TaskCategoryBadge';
import { Task } from '../../types/entities';

export function EventAndTaskInfo({
    task,
    apartmentName
}: {
    task?: Task;
    apartmentName?: string;
}) {
    return (
        <div
            style={{
                height: '100%',
                display: 'flex',
                gap: '1rem'
            }}
        >
            <span
                style={{
                    display: 'flex',
                    gap: '0.5rem',
                    alignItems: 'center',
                    height: '100%'
                }}
            >
                <Title order={4} lineClamp={1}>
                    {`${task?.name} (${apartmentName ?? ''})`}
                </Title>
            </span>
            <div
                style={{
                    display: 'flex',
                    gap: '0.5rem',
                    alignItems: 'center',
                    height: '100%'
                }}
            >
                {task?.category && (
                    <TaskCategoryBadge category={task.category} />
                )}
                {task && task.duration > 0 && (
                    <Text lineClamp={1} style={{ flexShrink: 0 }}>
                        {task?.duration} min
                    </Text>
                )}
            </div>
        </div>
    );
}

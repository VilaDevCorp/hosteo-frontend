import { Text, Tooltip } from '@mantine/core';
import {
    IconAlertTriangle,
    IconChecklist,
    IconClockEdit
} from '@tabler/icons-react';
import { ConflictDto, JobsInfo } from '../../types/entities';
import { useQuery } from '@tanstack/react-query';

function GroupCounter({
    icon,
    label,
    count
}: {
    icon: React.ReactNode;
    label: string;
    count: number;
}) {
    return (
        <Tooltip label={label}>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                }}
            >
                {icon}
                <Text size="lg" c={'var(--mantine-color-gray-9)'}>
                    {count}
                </Text>
            </div>
        </Tooltip>
    );
}

export function JobsIndicator({ onClick }: { onClick?: () => void }) {
    const containerStyles = {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        background: 'transparent',
        border: 'none',
        cursor: onClick ? 'pointer' : 'default'
    };

    const { data: jobsInfo } = useQuery<JobsInfo>({
        queryKey: ['schedulerInfo', 'jobs'],
        enabled: false
    });

    const { data: conflicts } = useQuery<ConflictDto[]>({
        queryKey: ['schedulerInfo', 'conflicts'],
        enabled: false
    });

    const unassignedCount = jobsInfo?.unassignedJobs?.length ?? 0;
    const uncompletedCount = jobsInfo?.uncompletedJobs?.length ?? 0;
    const conflictsCount = conflicts?.length ?? 0;

    if (!unassignedCount && !uncompletedCount && !conflictsCount) {
        return null;
    }

    const content = (
        <>
            <GroupCounter
                icon={
                    <IconClockEdit
                        size={26}
                        color="var(--mantine-color-orange-6)"
                    />
                }
                label="To assign"
                count={unassignedCount}
            />
            <GroupCounter
                icon={
                    <IconChecklist
                        size={26}
                        color="var(--mantine-color-remark-5)"
                    />
                }
                label="To complete"
                count={uncompletedCount}
            />
            <GroupCounter
                icon={
                    <IconAlertTriangle
                        size={26}
                        color="var(--mantine-color-red-7)"
                    />
                }
                label="Conflicts"
                count={conflictsCount}
            />
        </>
    );

    return onClick ? (
        <button onClick={onClick} style={containerStyles}>
            {content}
        </button>
    ) : (
        <div style={containerStyles}>{content}</div>
    );
}

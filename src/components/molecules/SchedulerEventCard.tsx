import { EventSchedulerDto } from '../../types/entities';
import { CONFLICT_TYPE, ConflictType } from '../../types/enums';
import { ActionIcon, Card, Text, Title, Tooltip } from '@mantine/core';
import styles from '../styles/DataTable.module.css';
import dayjs from 'dayjs';
import { conf } from '../../../conf';
import { useState } from 'react';
import {
    IconAlertTriangle,
    IconBed,
    IconChecklist,
    IconEdit,
    IconTrash
} from '@tabler/icons-react';
import { StateIndicator } from '../atoms/StateIndicator';

export function SchedulerEventCard({
    item,
    isStart,
    onClick,
    disabled,
    isSelected,
    relationColor,
    conflictType,
    onManageTasks,
    onEdit,
    onDelete
}: {
    item: EventSchedulerDto;
    isStart?: boolean;
    onClick?: (id: string) => void;
    disabled?: boolean;
    isSelected?: boolean;
    relationColor?: string;
    conflictType?: ConflictType;
    onManageTasks?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
}) {
    const [showContextMenu, setShowContextMenu] = useState<boolean>(false);

    const isFrozen = item.frozen;
    const isDisabled = disabled ?? isFrozen;
    const isClickable = Boolean(onClick && !isDisabled);
    const hasContextMenuActions = Boolean(onManageTasks || onEdit || onDelete);

    return (
        <div
            style={{
                flexShrink: 0,
                width: '100%',
                boxSizing: 'border-box',
                borderRadius: 'calc(0.5rem + 3px)',
                border: relationColor
                    ? `3px ${isSelected ? 'solid' : 'dashed'} ${relationColor}`
                    : '3px solid transparent'
            }}
        >
            <Card
                w={'100%'}
                className={isClickable ? styles.selectableCard : undefined}
                data-selected={isSelected ? 'true' : 'false'}
                onClick={
                    isClickable
                        ? (e) => {
                              e.stopPropagation();
                              onClick!(item.id);
                          }
                        : undefined
                }
                padding="0"
                shadow="sm"
                radius={'0.5rem'}
                style={{
                    opacity: isFrozen ? 0.5 : 1,
                    cursor: isClickable ? 'pointer' : 'default',
                    backgroundColor: isStart ? '#c7efcbff' : '#e5b3b3ff',
                    filter: isSelected ? 'brightness(0.8)' : 'none'
                }}
                onMouseEnter={
                    hasContextMenuActions && !isFrozen
                        ? () => setShowContextMenu(true)
                        : undefined
                }
                onMouseLeave={
                    hasContextMenuActions && !isFrozen
                        ? () => setShowContextMenu(false)
                        : undefined
                }
            >
                <Card.Section
                    style={{
                        position: 'relative',
                        height: '36px',
                        backgroundImage: `url(${item.apartmentImageUrl ?? '/apartment_placeholder.svg'})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                    }}
                >
                    <div
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            padding: '0.5rem',
                            display: 'flex',
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            backgroundColor: 'rgba(255, 255, 255, 0.8)'
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                flex: 1,
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}
                        >
                            <IconBed size={16} />
                            <Title
                                order={4}
                                style={{
                                    display: '-webkit-box',
                                    WebkitBoxOrient: 'vertical',
                                    WebkitLineClamp: 1,
                                    overflow: 'hidden',
                                    fontSize: '0.875rem'
                                }}
                                fw={'lighter'}
                                c="black"
                            >
                                {item.apartmentName}
                            </Title>
                        </div>
                        {conflictType && (
                            <Tooltip
                                label={
                                    conflictType === CONFLICT_TYPE.OVERLAPPING
                                        ? 'Overlapping conflict'
                                        : 'Cleaning conflict'
                                }
                            >
                                <IconAlertTriangle
                                    size={16}
                                    color="var(--mantine-color-red-7)"
                                    style={{ flexShrink: 0 }}
                                />
                            </Tooltip>
                        )}
                        {showContextMenu && !isFrozen && (
                            <div
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    display: 'flex',
                                    justifyContent: 'flex-end'
                                }}
                            >
                                <div
                                    style={{
                                        padding: '.2rem',
                                        backgroundColor:
                                            'rgba(255, 255, 255, 0.92)',

                                        height: '2rem',
                                        display: 'flex',
                                        gap: '0.5rem'
                                    }}
                                >
                                    {onManageTasks && (
                                        <ActionIcon
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onManageTasks();
                                            }}
                                            variant="subtle"
                                        >
                                            <IconChecklist size={16} />
                                        </ActionIcon>
                                    )}
                                    <ActionIcon
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onEdit?.();
                                        }}
                                        variant="subtle"
                                    >
                                        <IconEdit size={16} />
                                    </ActionIcon>
                                    <ActionIcon
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onDelete?.();
                                        }}
                                        color="error"
                                        variant="subtle"
                                    >
                                        <IconTrash size={16} />
                                    </ActionIcon>
                                </div>
                            </div>
                        )}
                    </div>
                </Card.Section>

                <Card.Section
                    p="0.5rem"
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                    }}
                >
                    <div>
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}
                        >
                            <Text size="sm" fw={'bold'}>
                                {dayjs
                                    .unix(
                                        isStart ? item.startDate : item.endDate
                                    )
                                    .format(conf.timeFormat)}
                            </Text>
                            <StateIndicator state={item.state} size="md" />
                            {item.overdue && (
                                <Text size="xs" c="red" fw="bold">
                                    Overdue
                                </Text>
                            )}
                        </div>
                        <Text size="sm" fw={'normal'}>
                            {item.name}
                        </Text>
                    </div>
                </Card.Section>
            </Card>
        </div>
    );
}

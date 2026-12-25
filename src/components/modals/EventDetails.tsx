import { Divider, Text, useMantineTheme } from '@mantine/core';
import { EventWithAssignments } from '../../types/entities';
import { useScreen } from '../../hooks/useScreen';
import { PlatformIcon } from '../atoms/PlatformIcon';
import { ApartmentStateBadge } from '../atoms/ApartmentStateBadge';
import dayjs from 'dayjs';
import { conf } from '../../../conf';
import { IconLogin, IconLogout } from '@tabler/icons-react';
import { Img } from '../atoms/Img';
import { TaskManager } from '../organism/TaskManager';

export function EventDetails({
    entity: event
}: {
    entity?: EventWithAssignments;
}) {
    const { isTablet } = useScreen();
    const theme = useMantineTheme();

    return event ? (
        <div
            style={{
                display: 'flex',
                gap: '1rem',
                flexDirection: 'column',
                height: '100%'
            }}
        >
            <div
                style={{
                    display: 'flex',
                    gap: '1rem',

                    flexDirection: isTablet ? 'row' : 'column'
                }}
            >
                <Img
                    src={event.apartment.imageUrl}
                    placeholder="/apartment_placeholder.svg"
                    h={120}
                    style={{
                        objectFit: 'fill',
                        objectPosition: isTablet ? 'left' : 'center'
                    }}
                    alt="Apartment picture"
                />
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                        width: '100%',
                        justifyContent: 'space-between'
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                            alignItems: 'center'
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                gap: '0.5rem',
                                alignItems: 'center'
                            }}
                        >
                            <PlatformIcon platform={event.source} size={24} />
                            <Text>{event.apartment.name}</Text>
                        </div>
                        <ApartmentStateBadge state={event.apartment.state} />
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            gap: '0.5rem',
                            flexDirection: 'column'
                        }}
                    >
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <IconLogin color={theme.colors.success[5]} />
                            <Text>
                                {dayjs
                                    .unix(event.startDate)
                                    .format(conf.dateTimeWithWeekDayAndTime)}
                            </Text>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <IconLogout color={theme.colors.error[5]} />
                            <Text>
                                {dayjs
                                    .unix(event.endDate)
                                    .format(conf.dateTimeWithWeekDayAndTime)}
                            </Text>
                        </div>
                    </div>
                </div>
            </div>
            <Divider />
            <TaskManager event={event} />
        </div>
    ) : (
        <></>
    );
}

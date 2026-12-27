import {
    IconBed,
    IconCalendarWeek,
    IconCash,
    IconEdit,
    IconHome,
    IconLogout,
    IconUsers
} from '@tabler/icons-react';
import { useLocation, useNavigate } from 'react-router-dom';
import styles from './SideNav.module.css';
import logo from '/logo_icon.svg';
import { Button, Indicator, Menu, Tooltip } from '@mantine/core';
import { Img } from '../../atoms/Img';
import { useAuth } from '../../../hooks/useAuth';
import { useApi } from '../../../hooks/useApi';
import { ProfileModal } from '../../modals/ProfileModal';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ConflictDto } from '../../../types/entities';

const navItems = [
    {
        icon: <IconCalendarWeek size={26} stroke={2.25} />,
        path: '/',
        tooltip: 'Scheduler'
    },
    {
        icon: <IconBed size={26} stroke={2.25} />,
        path: '/events',
        tooltip: 'Events'
    },
    {
        icon: <IconHome size={26} stroke={2.25} />,
        path: '/apartments',
        tooltip: 'Apartments'
    },
    {
        icon: <IconUsers size={26} stroke={2.25} />,
        path: '/workers',
        tooltip: 'Workers'
    },
    {
        icon: <IconCash size={26} stroke={2.25} />,
        path: '/finances',
        tooltip: 'Finances'
    }
];

export function SideNav() {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, user } = useAuth();
    const { getConflicts } = useApi();

    const { data: conflicts } = useQuery<ConflictDto[]>({
        queryKey: ['schedulerInfo', 'conflicts'],
        queryFn: async () => {
            return await getConflicts();
        }
    });

    const conflictsCount = conflicts?.length ?? 0;

    const [profileModalOpened, setProfileModalOpened] = useState(false);

    return (
        <nav className={styles.sideNav}>
            <ul>
                <a
                    onClick={() => navigate('/')}
                    className={styles.navItem}
                    style={{ marginBottom: '0.5rem' }}
                >
                    <img
                        src={logo}
                        alt="Logo"
                        style={{ width: '36px', height: '36px' }}
                    />
                </a>
                {navItems.map((item, index) => {
                    const isScheduler = item.path === '/';
                    const tooltipLabel =
                        isScheduler && conflictsCount > 0
                            ? `${item.tooltip} (${conflictsCount} ${conflictsCount === 1 ? 'conflict' : 'conflicts'})`
                            : item.tooltip;

                    return (
                        <Tooltip
                            label={tooltipLabel}
                            key={index}
                            position="right"
                            withArrow
                        >
                            <a
                                onClick={() => navigate(item.path)}
                                className={`${location.pathname === item.path ? styles.isActive : ''} ${styles.navItem} `}
                            >
                                {isScheduler ? (
                                    <Indicator
                                        label={
                                            conflictsCount > 99
                                                ? '99+'
                                                : conflictsCount
                                        }
                                        disabled={conflictsCount === 0}
                                        color="red.7"
                                        size={16}
                                        offset={2}
                                        zIndex={1}
                                        withBorder
                                        styles={{
                                            root: { display: 'flex' },
                                            indicator: {
                                                fontWeight: 700,
                                                fontSize: '0.65rem',
                                                padding: '0 4px'
                                            }
                                        }}
                                    >
                                        {item.icon}
                                    </Indicator>
                                ) : (
                                    item.icon
                                )}
                            </a>
                        </Tooltip>
                    );
                })}
            </ul>
            <Menu position="right-start" withArrow>
                <Menu.Target>
                    <Button
                        variant="transparent"
                        p={0}
                        w={'3rem'}
                        h={'3rem'}
                        radius={'50%'}
                        className={styles.profileButton}
                    >
                        <Img
                            src={user?.imageUrl}
                            placeholder="/user_placeholder.svg"
                            alt="User profile"
                            w={'3rem'}
                            h={'3rem'}
                            radius={'50%'}
                            fit="cover"
                        />
                    </Button>
                </Menu.Target>

                <Menu.Dropdown>
                    <Menu.Item
                        leftSection={<IconEdit size={16} />}
                        onClick={() => setProfileModalOpened(true)}
                    >
                        Profile
                    </Menu.Item>
                    <Menu.Item
                        className={styles.logoutButton}
                        leftSection={<IconLogout size={16} />}
                        onClick={() => {
                            logout();
                        }}
                    >
                        Logout
                    </Menu.Item>
                </Menu.Dropdown>
            </Menu>
            <ProfileModal
                opened={profileModalOpened}
                onClose={() => setProfileModalOpened(false)}
            />
        </nav>
    );
}

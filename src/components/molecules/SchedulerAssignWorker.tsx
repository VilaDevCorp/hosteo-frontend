import { Loader, Select, SelectProps, Text } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconSearch } from '@tabler/icons-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useCrud } from '../../hooks/useCrud';
import { Worker } from '../../types/entities';
import { Page } from '../../types/types';
import { Flag } from '../atoms/Flag';
import { Img } from '../atoms/Img';

export function SchedulerAssignWorker({
    assignedWorker,
    onSelect,
    error
}: {
    assignedWorker: Worker | undefined;
    onSelect: (worker: Worker) => void;
    error?: string;
}) {
    const { search: searchWorkers } = useCrud<Worker>('worker');
    const [searchValue, setSearchValue] = useState<string>(
        assignedWorker?.name ?? ''
    );
    const [dropdownOpened, setDropdownOpened] = useState<boolean>(false);

    const effectiveSearch =
        assignedWorker && searchValue === assignedWorker.name
            ? ''
            : searchValue.trim();

    const [debouncedSearch] = useDebouncedValue(effectiveSearch, 250);

    useEffect(() => {
        if (!dropdownOpened) {
            setSearchValue(assignedWorker?.name ?? '');
        }
    }, [assignedWorker, dropdownOpened]);

    const {
        data: workerPage,
        isLoading,
        isFetching
    } = useQuery<Page<Worker>>({
        queryKey: ['workers', 'assignment-selection', debouncedSearch],
        queryFn: () =>
            searchWorkers(0, 15, {
                name: debouncedSearch,
                visible: true
            }),
        placeholderData: keepPreviousData,
        staleTime: 30_000
    });

    const workersById = useMemo(() => {
        const map = new Map<string, Worker>();
        if (assignedWorker) {
            map.set(assignedWorker.id, assignedWorker);
        }
        for (const worker of workerPage?.content ?? []) {
            map.set(worker.id, worker);
        }
        return map;
    }, [assignedWorker, workerPage]);

    const options = useMemo(() => {
        const content = workerPage?.content ?? [];
        const list = content.map((worker) => ({
            value: worker.id,
            label: worker.name
        }));

        if (
            assignedWorker &&
            !content.some((worker) => worker.id === assignedWorker.id) &&
            (!effectiveSearch ||
                assignedWorker.name
                    .toLowerCase()
                    .includes(effectiveSearch.toLowerCase()))
        ) {
            list.unshift({
                value: assignedWorker.id,
                label: assignedWorker.name
            });
        }

        return list;
    }, [assignedWorker, workerPage, effectiveSearch]);

    const renderOption: SelectProps['renderOption'] = ({ option }) => {
        const worker = workersById.get(option.value);
        return (
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    width: '100%'
                }}
            >
                <Img
                    src={worker?.imageUrl}
                    placeholder="/user_placeholder.svg"
                    w={24}
                    h={24}
                    radius="50%"
                    fit="cover"
                    alt={worker?.name ?? 'Worker picture'}
                    style={{ flexShrink: 0 }}
                />
                <Text
                    size="sm"
                    lineClamp={1}
                    style={{ flex: 1, whiteSpace: 'nowrap' }}
                >
                    {option.label}
                </Text>
                {worker && <Flag country={worker.language} />}
            </div>
        );
    };

    return (
        <div
            style={{
                width: '100%',
                minWidth: '13rem',
                maxWidth: '16rem'
            }}
            onKeyDown={(e) => {
                if (
                    dropdownOpened &&
                    (e.key === 'Enter' || e.key === 'Escape')
                ) {
                    e.stopPropagation();
                }
            }}
        >
            <Select
                placeholder="Search worker..."
                searchable
                allowDeselect={false}
                value={assignedWorker?.id ?? null}
                searchValue={searchValue}
                onSearchChange={setSearchValue}
                onDropdownOpen={() => setDropdownOpened(true)}
                onDropdownClose={() => {
                    setDropdownOpened(false);
                    setSearchValue(assignedWorker?.name ?? '');
                }}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(value) => {
                    if (!value) return;
                    const worker = workersById.get(value);
                    if (worker) {
                        onSelect(worker);
                        setSearchValue(worker.name);
                    }
                }}
                data={options}
                filter={({ options: opts }) => opts}
                renderOption={renderOption}
                leftSection={
                    assignedWorker && !dropdownOpened ? (
                        <Img
                            src={assignedWorker.imageUrl}
                            placeholder="/user_placeholder.svg"
                            w={20}
                            h={20}
                            radius="50%"
                            fit="cover"
                            alt={assignedWorker.name}
                        />
                    ) : (
                        <IconSearch size={16} />
                    )
                }
                rightSection={
                    dropdownOpened && isFetching ? (
                        <Loader size={14} />
                    ) : undefined
                }
                nothingFoundMessage={
                    isLoading ? 'Loading workers...' : 'No workers found'
                }
                error={error}
            />
        </div>
    );
}

import { Button, Modal, Text } from '@mantine/core';
import { DatePicker } from '@mantine/dates';
import { useMutation } from '@tanstack/react-query';
import { IconAlertCircle, IconFileText } from '@tabler/icons-react';
import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { useError } from '../../hooks/useError';
import { useScreen } from '../../hooks/useScreen';
import { WorkerInstructions } from '../../types/entities';
import { generateWorkerInstructionsList } from '../../utils/instructions';
import { ModalButtons } from '../molecules/ModalButtons';

interface GenerateInstructionsModalProps {
    opened: boolean;
    onClose: () => void;
    onGenerated: (workerInstructions: WorkerInstructions[]) => void;
}

export function GenerateInstructionsModal({
    opened,
    onClose,
    onGenerated
}: GenerateInstructionsModalProps) {
    const { getWorkerAssignments } = useApi();
    const { handleError } = useError();
    const { isTablet } = useScreen();

    const [dateRange, setDateRange] = useState<[string | null, string | null]>([
        null,
        null
    ]);
    const [dateRangeError, setDateRangeError] = useState<string | undefined>(
        undefined
    );

    const generateInstructions = async () => {
        const [startDate, endDate] = dateRange;
        if (!startDate || !endDate) {
            throw new Error('A start and end date must be selected');
        }
        const workerAssignments = await getWorkerAssignments(
            startDate,
            endDate
        );
        return generateWorkerInstructionsList(workerAssignments);
    };

    const { mutate: generateMutation, isPending: isLoading } = useMutation({
        mutationFn: generateInstructions,
        onSuccess: onGenerated,
        onError: handleError
    });

    const closeModal = () => {
        if (isLoading) {
            return;
        }
        onClose();
    };

    const onSubmit = () => {
        if (!dateRange[0] || !dateRange[1]) {
            setDateRangeError('A start and end date must be selected');
            return;
        }
        setDateRangeError(undefined);
        generateMutation();
    };

    return (
        <Modal
            opened={opened}
            onClose={closeModal}
            title="Generate Instructions"
            closeOnEscape={false}
            onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape') {
                    closeModal();
                }
            }}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    alignItems: 'center'
                }}
            >
                <div style={{ maxWidth: '100%', overflowX: 'auto' }}>
                    <DatePicker
                        type="range"
                        value={dateRange}
                        onChange={(value) => {
                            setDateRange(value);
                            if (value[0] && value[1]) {
                                setDateRangeError(undefined);
                            }
                        }}
                        numberOfColumns={isTablet ? 2 : 1}
                    />
                </div>
                {dateRangeError && (
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            color: 'var(--mantine-color-red-6)'
                        }}
                    >
                        <IconAlertCircle size={14} style={{ flexShrink: 0 }} />
                        <Text size="xs" c="red">
                            {dateRangeError}
                        </Text>
                    </div>
                )}
                <ModalButtons>
                    <Button
                        variant="outline"
                        onClick={closeModal}
                        disabled={isLoading}
                    >
                        Cancel
                    </Button>
                    <Button
                        leftSection={<IconFileText size={18} />}
                        onClick={onSubmit}
                        loading={isLoading}
                        disabled={isLoading}
                    >
                        Generate
                    </Button>
                </ModalButtons>
            </div>
        </Modal>
    );
}

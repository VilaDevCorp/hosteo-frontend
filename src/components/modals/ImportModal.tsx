import { useState } from 'react';
import { Button, FileInput, Modal, Select } from '@mantine/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { IconUpload } from '@tabler/icons-react';
import { IMPORT_SOURCE, ImportSource } from '../../types/enums';
import { useApi } from '../../hooks/useApi';
import { useError } from '../../hooks/useError';
import { notEmptyValidator, useValidator } from '../../hooks/useValidator';
import { ModalButtons } from '../molecules/ModalButtons';

interface ImportModalProps {
    opened: boolean;
    onClose: () => void;
    onOpenIssuesModal: (nSuccessItems: number) => void;
}

export function ImportModal({
    opened,
    onClose,
    onOpenIssuesModal
}: ImportModalProps) {
    const { importReservations } = useApi();
    const { handleError } = useError();

    const [source, setSource] = useState<ImportSource | null>(null);
    const [file, setFile] = useState<File | null>(null);

    const {
        dirty: sourceDirty,
        error: sourceError,
        message: sourceMessage,
        validate: sourceValidate,
        activateDirty: setDirtySource
    } = useValidator(source || '', [notEmptyValidator]);

    const {
        dirty: fileDirty,
        error: fileError,
        message: fileMessage,
        validate: fileValidate,
        activateDirty: setDirtyFile
    } = useValidator(file ? file.name : '', [notEmptyValidator]);

    const queryClient = useQueryClient();

    const invalidateQueries = () => {
        queryClient.invalidateQueries({ queryKey: ['events'] });
        queryClient.invalidateQueries({ queryKey: ['event'] });
        queryClient.invalidateQueries({ queryKey: ['assignment'] });
        queryClient.invalidateQueries({ queryKey: ['apartments'] });
        queryClient.invalidateQueries({ queryKey: ['apartment'] });
        queryClient.invalidateQueries({ queryKey: ['schedulerInfo'] });
        queryClient.invalidateQueries({ queryKey: ['failedImportedEvents'] });
        queryClient.invalidateQueries({ queryKey: ['importedEvents'] });
    };

    const onImported = (nSuccessItems: number) => {
        invalidateQueries();
        onClose();
        onOpenIssuesModal(nSuccessItems);
    };

    const importEvents = async (file: File | null) => {
        if (!source || !file) {
            throw new Error('Source and file must be provided');
        }
        const result = await importReservations(file, source);
        console.log(result);
        return result.successCount;
    };

    const { mutate: importMutation, isPending: isLoading } = useMutation({
        mutationFn: importEvents,
        onSuccess: (data) => onImported(data),
        onError: handleError
    });

    const onSubmit = () => {
        const isSourceValid = sourceValidate();
        const isFileValid = fileValidate();
        if (!isSourceValid || !isFileValid) return;

        importMutation(file);
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title="Import Reservations"
            closeOnEscape={false}
            onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape') {
                    onClose();
                }
            }}
        >
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    onSubmit();
                }}
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem'
                }}
            >
                <Select
                    label="Platform"
                    placeholder="Select platform"
                    data={[
                        { value: IMPORT_SOURCE.BOOKING, label: 'Booking.com' },
                        { value: IMPORT_SOURCE.AIRBNB, label: 'Airbnb' }
                    ]}
                    value={source}
                    onChange={(val) => {
                        setSource(val as ImportSource | null);
                        setDirtySource();
                    }}
                    onBlur={() => setDirtySource()}
                    error={
                        sourceError && sourceDirty ? sourceMessage : undefined
                    }
                    withAsterisk
                    allowDeselect={false}
                />
                <FileInput
                    label="CSV file"
                    placeholder="Select or drop your .csv file"
                    accept=".csv"
                    value={file}
                    onChange={(val) => {
                        setFile(val);
                        setDirtyFile();
                    }}
                    onBlur={() => setDirtyFile()}
                    error={fileError && fileDirty ? fileMessage : undefined}
                    withAsterisk
                    clearable
                />
                <ModalButtons>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        leftSection={<IconUpload size={18} />}
                        loading={isLoading}
                        disabled={isLoading}
                    >
                        Import
                    </Button>
                </ModalButtons>
            </form>
        </Modal>
    );
}

import { Modal as MantineModal } from '@mantine/core';
import React from 'react';
import { useScreen } from '../../hooks/useScreen';
import { Z_INDEX } from '../../utils/zIndex';

interface ModalProps {
    opened: boolean;
    onClose: () => void;
    title: React.ReactNode;
    children: React.ReactNode;
    removeHeader?: boolean;
    size?: 'sm' | 'md' | 'lg';
    zIndex?: number;
}

export function Modal({
    opened,
    onClose,
    title,
    children,
    removeHeader,
    size = 'lg',
    zIndex = Z_INDEX.modal
}: ModalProps) {
    const { isLaptop } = useScreen();
    return (
        <MantineModal
            opened={opened}
            onClose={onClose}
            size={size}
            zIndex={zIndex}
            title={title}
            withCloseButton={!removeHeader}
            closeOnEscape={false}
            onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape') {
                    onClose();
                }
            }}
            styles={{
                body: {
                    height: isLaptop ? 'auto' : '100%',
                    overflow: 'hidden'
                }
            }}
        >
            {children}
        </MantineModal>
    );
}

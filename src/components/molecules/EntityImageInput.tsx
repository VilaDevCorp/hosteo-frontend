import { Button, FileButton, Group, Stack, Text } from '@mantine/core';
import { IconPhotoPlus, IconTrash } from '@tabler/icons-react';
import { useRef, useState } from 'react';
import { EntityImageController } from '../../hooks/useEntityImage';
import {
    ACCEPTED_IMAGE_ACCEPT_ATTR,
    IMAGE_HINT,
    optimizeImageFile,
    validateImageFile,
    validateImageType
} from '../../utils/imageUtils';
import { Img } from '../atoms/Img';

export function EntityImageInput({
    image,
    placeholderSrc,
    alt,
    label = 'Image',
    disabled,
    rounded
}: {
    image: EntityImageController;
    placeholderSrc: string;
    alt: string;
    label?: string;
    disabled?: boolean;
    rounded?: boolean;
}) {
    const [error, setError] = useState<string | undefined>(undefined);
    const [isOptimizing, setIsOptimizing] = useState(false);
    const requestIdRef = useRef(0);

    const onFileSelected = async (file: File | null) => {
        if (!file) {
            return;
        }
        const typeError = validateImageType(file);
        if (typeError) {
            setError(typeError);
            return;
        }

        const requestId = ++requestIdRef.current;
        setError(undefined);
        setIsOptimizing(true);
        try {
            const optimized = await optimizeImageFile(file);
            if (requestId !== requestIdRef.current) {
                return;
            }
            const validationError = validateImageFile(optimized);
            setError(validationError);
            if (!validationError) {
                image.selectFile(optimized);
            }
        } catch {
            if (requestId === requestIdRef.current) {
                setError('Could not process image');
            }
        } finally {
            if (requestId === requestIdRef.current) {
                setIsOptimizing(false);
            }
        }
    };

    const onRemove = () => {
        requestIdRef.current++;
        setIsOptimizing(false);
        setError(undefined);
        image.remove();
    };

    return (
        <Stack gap={'0.5rem'}>
            <Text size="sm" fw={500}>
                {label}
            </Text>
            <Group align="center" gap={'2rem'} wrap="nowrap">
                <Img
                    src={image.previewSrc}
                    placeholder={placeholderSrc}
                    alt={alt}
                    radius={rounded ? '50%' : 'md'}
                    w={'7.5rem'}
                    h={rounded ? '7.5rem' : '5rem'}
                    fit="cover"
                />
                <Stack gap={'0.5rem'} align="flex-start">
                    <FileButton
                        onChange={onFileSelected}
                        accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
                        disabled={disabled || isOptimizing}
                    >
                        {(props) => (
                            <Button
                                {...props}
                                size="xs"
                                variant="outline"
                                loading={isOptimizing}
                                leftSection={<IconPhotoPlus size={'1rem'} />}
                            >
                                {image.previewSrc
                                    ? 'Change image'
                                    : 'Add image'}
                            </Button>
                        )}
                    </FileButton>
                    {image.previewSrc && (
                        <Button
                            size="xs"
                            variant="transparent"
                            color="error"
                            leftSection={<IconTrash size={'1rem'} />}
                            onClick={onRemove}
                            disabled={disabled || isOptimizing}
                        >
                            Remove image
                        </Button>
                    )}
                    <Text size="xs" c="dimmed">
                        {IMAGE_HINT}
                    </Text>
                    {error && (
                        <Text size="xs" c="error">
                            {error}
                        </Text>
                    )}
                </Stack>
            </Group>
        </Stack>
    );
}

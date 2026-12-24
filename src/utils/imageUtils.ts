export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export const MAX_IMAGE_DIMENSION = 800;

export const IMAGE_QUALITY = 0.82;

export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg'];

export const ACCEPTED_IMAGE_ACCEPT_ATTR = ACCEPTED_IMAGE_TYPES.join(',');

export const IMAGE_HINT = 'PNG or JPEG (automatically optimized).';

export const validateImageType = (file: File): string | undefined => {
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        return 'Use a PNG or JPEG image';
    }
    return undefined;
};

export const validateImageFile = (file: File): string | undefined => {
    const typeError = validateImageType(file);
    if (typeError) {
        return typeError;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return 'File is too large (max 5 MB)';
    }
    return undefined;
};

const loadImageSource = async (
    file: File
): Promise<{
    source: CanvasImageSource;
    width: number;
    height: number;
    cleanup: () => void;
}> => {
    if (typeof createImageBitmap === 'function') {
        const bitmap = await createImageBitmap(file);
        return {
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            cleanup: () => bitmap.close()
        };
    }

    const objectUrl = URL.createObjectURL(file);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const element = new Image();
            element.onload = () => resolve(element);
            element.onerror = () => reject(new Error('Failed to load image'));
            element.src = objectUrl;
        });
        return {
            source: img,
            width: img.naturalWidth,
            height: img.naturalHeight,
            cleanup: () => URL.revokeObjectURL(objectUrl)
        };
    } catch (error) {
        URL.revokeObjectURL(objectUrl);
        throw error;
    }
};

/**
 * Resizes large images to fit within MAX_IMAGE_DIMENSION and compresses them
 * as JPEG before upload. Leaves already-small images untouched if re-encoding
 * wouldn't save space.
 */
export const optimizeImageFile = async (file: File): Promise<File> => {
    const { source, width, height, cleanup } = await loadImageSource(file);
    try {
        const scale = Math.min(
            1,
            MAX_IMAGE_DIMENSION / Math.max(width, height)
        );
        const targetWidth = Math.max(1, Math.round(width * scale));
        const targetHeight = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return file;
        }

        // Fill with white before drawing so transparent PNGs don't get a black background in JPEG.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/jpeg', IMAGE_QUALITY)
        );
        if (!blob) {
            return file;
        }

        if (scale === 1 && blob.size >= file.size) {
            return file;
        }

        const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
        return new File([blob], `${baseName}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now()
        });
    } finally {
        cleanup();
    }
};

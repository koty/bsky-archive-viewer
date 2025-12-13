import { useState, useEffect } from 'react';

interface ImageEmbedProps {
    embed: any;
    getBlob: (cid: string) => Promise<Uint8Array | null>;
}

const ImageEmbed = ({ embed, getBlob }: ImageEmbedProps) => {
    const [imageUrls, setImageUrls] = useState<string[]>([]);

    useEffect(() => {
        const urls: string[] = [];
        let active = true;

        async function loadImages() {
            if (embed.images && Array.isArray(embed.images)) {
                for (const image of embed.images) {
                    if (image.image && image.image.ref) {
                        const cid = image.image.ref.$link || image.image.ref['/'];
                        if (cid) {
                            const blobBytes = await getBlob(cid);
                            if (blobBytes && active) {
                                const blob = new Blob([blobBytes as unknown as BlobPart], { type: 'image/jpeg' }); // MimeType might be generic
                                const url = URL.createObjectURL(blob);
                                urls.push(url);
                            }
                        }
                    }
                }
                if (active) {
                    setImageUrls(urls);
                }
            }
        }
        loadImages();

        return () => {
            active = false;
            urls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [embed, getBlob]);

    if (imageUrls.length === 0) return null;

    return (
        <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {imageUrls.map((url, index) => (
                <div key={index} style={{
                    maxWidth: '100%',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: '1px solid #444'
                }}>
                    <img
                        src={url}
                        alt={embed.images[index]?.alt || 'Attached image'}
                        style={{ display: 'block', maxWidth: '100%', maxHeight: '500px', objectFit: 'contain' }}
                    />
                </div>
            ))}
        </div>
    );
};

export default ImageEmbed;

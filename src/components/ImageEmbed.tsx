import { useState, useEffect } from 'react';
import { extractCid } from '../utils/carParser';

import type { BskyEmbed } from '../types/bsky';

interface ImageEmbedProps { embed: BskyEmbed; getBlob: (cid: string) => Promise<Uint8Array | null> }

export default function ImageEmbed({ embed, getBlob }: ImageEmbedProps) {
    const [imageUrls, setImageUrls] = useState<{ url: string; aspectRatio?: { width: number; height: number } }[]>([]);

    useEffect(() => {
        let active = true;
        const urls: string[] = [];

        async function loadImages() {
            const loadedImages: { url: string; aspectRatio?: { width: number; height: number } }[] = [];

            let images;
            if (embed && '$type' in embed) {
                if (embed.$type === 'app.bsky.embed.images') {
                    images = embed.images;
                } else if (embed.$type === 'app.bsky.embed.recordWithMedia' && embed.media.$type === 'app.bsky.embed.images') {
                    images = embed.media.images;
                }
            }

            if (images && Array.isArray(images)) {
                for (const image of images) {
                    const cid = extractCid(image.image.ref);
                    if (!cid) continue;

                    try {
                        const blob = await getBlob(cid);
                        if (blob) {
                            const blobObj = new Blob([blob as unknown as BlobPart], { type: 'image/jpeg' });
                            const url = URL.createObjectURL(blobObj);
                            urls.push(url);
                            loadedImages.push({
                                url,
                                aspectRatio: image.aspectRatio
                            });
                        }
                    } catch (e) {
                        console.error("Failed to load image blob", cid, e);
                    }
                }
            }

            if (active) {
                setImageUrls(loadedImages);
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
        <div className="embed-images" style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {imageUrls.map((img, i) => (
                <div key={i} style={{
                    maxWidth: '100%',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    aspectRatio: img.aspectRatio ? `${img.aspectRatio.width} / ${img.aspectRatio.height}` : undefined
                }}>
                    <img
                        src={img.url}
                        alt="Embedded content"
                        style={{ display: 'block', maxWidth: '100%', maxHeight: '500px', objectFit: 'contain' }}
                    />
                </div>
            ))}
        </div>
    );
}

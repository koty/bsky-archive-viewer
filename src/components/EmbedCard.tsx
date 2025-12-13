import { useState, useEffect } from 'react';
import { extractCid } from '../utils/carParser';

import type { BskyEmbed } from '../types/bsky';

interface EmbedCardProps { embed: BskyEmbed; getBlob: (cid: string) => Promise<Uint8Array | null> }

export default function EmbedCard({ embed, getBlob }: EmbedCardProps) {
    const [thumbUrl, setThumbUrl] = useState<string | null>(null);

    // Determine if we have an external embed to show
    let external: { title?: string; description?: string; uri: string; thumb?: { ref: unknown } } | undefined;
    if (embed && '$type' in embed) {
        if (embed.$type === 'app.bsky.embed.external') {
            external = embed.external;
        } else if (embed.$type === 'app.bsky.embed.recordWithMedia' && embed.media.$type === 'app.bsky.embed.external') {
            external = embed.media.external;
        }
    }

    const thumbRef = external?.thumb;

    useEffect(() => {
        let active = true;
        let url: string | null = null;

        async function loadThumb() {
            if (thumbRef && thumbRef.ref) {
                const cid = extractCid(thumbRef.ref);
                if (cid) {
                    try {
                        const blob = await getBlob(cid);
                        if (blob) {
                            const blobObj = new Blob([blob as unknown as BlobPart], { type: 'image/jpeg' });
                            url = URL.createObjectURL(blobObj);
                            if (active) {
                                setThumbUrl(url);
                            }
                        }
                    } catch (e) {
                        console.error("Failed to load thumb blob", cid, e);
                    }
                }
            }
        }

        loadThumb();

        return () => {
            active = false;
            if (url) URL.revokeObjectURL(url);
        };
    }, [thumbRef, getBlob]);

    if (!external) return null;
    const { title, description, uri } = external;

    return (
        <a
            href={uri}
            target="_blank"
            rel="noopener noreferrer"
            className="embed-card"
            style={{
                maxWidth: '100%',
                display: 'block',
                border: '1px solid #e0e0e0',
                borderRadius: '12px',
                textDecoration: 'none',
                color: 'inherit',
                marginTop: '0.5rem',
                overflow: 'hidden'
            }}
        >
            {thumbUrl && (
                <div className="embed-thumb" style={{ height: '200px', overflow: 'hidden' }}>
                    <img src={thumbUrl} alt={title || 'Link thumbnail'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
            )}
            <div className="embed-content" style={{ padding: '0.75rem' }}>
                <div className="embed-title" style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>{title}</div>
                <div className="embed-description" style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{description}</div>
                <div className="embed-uri" style={{ fontSize: '0.8rem', color: '#888' }}>{new URL(uri).hostname}</div>
            </div>
        </a>
    );
}

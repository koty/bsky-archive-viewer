import { useState, useEffect } from 'react';

interface EmbedCardProps {
    embed: any;
    getBlob: (cid: string) => Promise<Uint8Array | null>;
}

const EmbedCard = ({ embed, getBlob }: EmbedCardProps) => {
    const [imageUrl, setImageUrl] = useState<string | null>(null);

    useEffect(() => {
        let objectUrl: string | null = null;

        async function loadThumbnail() {
            if (embed.external.thumb && embed.external.thumb.ref) {
                const cid = embed.external.thumb.ref.$link || embed.external.thumb.ref['/']; // Handle potential link variation
                if (cid) {
                    const blobBytes = await getBlob(cid);
                    if (blobBytes) {
                        const blob = new Blob([blobBytes as unknown as BlobPart], { type: embed.external.thumb.mimeType || 'image/jpeg' });
                        objectUrl = URL.createObjectURL(blob);
                        setImageUrl(objectUrl);
                    }
                }
            }
        }
        loadThumbnail();

        return () => {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [embed, getBlob]);

    const { uri, title, description } = embed.external;

    return (
        <a
            href={uri}
            target="_blank"
            rel="noopener noreferrer"
            style={{
                display: 'flex',
                border: '1px solid #444',
                borderRadius: '8px',
                marginTop: '0.5rem',
                textDecoration: 'none',
                color: 'inherit',
                overflow: 'hidden',
                background: '#222',
                maxWidth: '100%'
            }}
        >
            {imageUrl && (
                <div style={{ flex: '0 0 120px', background: `url(${imageUrl}) center/cover no-repeat` }} />
            )}
            <div style={{ padding: '0.75rem', flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 'bold', marginBottom: '0.25rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</div>
                <div style={{ fontSize: '0.85rem', color: '#aaa', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{description}</div>
            </div>
        </a>
    );
};

export default EmbedCard;

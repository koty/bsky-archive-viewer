import { CarReader } from '@ipld/car';
import { decode } from '@ipld/dag-cbor';
import { CID } from 'multiformats/cid';


export interface BskyPost {
    uri?: string;
    cid: string;
    text: string;
    createdAt: string;
    $type: string;
    [key: string]: any;
}

export async function parseCarFile(buffer: ArrayBuffer): Promise<{ posts: BskyPost[]; getBlob: (cidStr: string) => Promise<Uint8Array | null>; }> {
    const reader = await CarReader.fromBytes(new Uint8Array(buffer));
    const posts: BskyPost[] = [];

    for await (const { cid, bytes } of reader.blocks()) {
        try {
            // Attempt to decode everything as DAG-CBOR
            // Some blocks might be raw bytes or other formats, so we catch errors
            const decoded = decode(bytes) as any;

            // Check if it looks like a BlueSky post
            if (decoded && decoded.$type === 'app.bsky.feed.post' && decoded.text && decoded.createdAt) {
                posts.push({
                    cid: cid.toString(),
                    text: decoded.text,
                    createdAt: decoded.createdAt,
                    $type: decoded.$type,
                    ...decoded
                });
            }
        } catch (e) {
            // Ignore decode errors, as not all blocks are CBOR
        }
    }

    // Sort by date descending
    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const getBlob = async (cidStr: string): Promise<Uint8Array | null> => {
        try {
            const cid = CID.parse(cidStr);
            const block = await reader.get(cid);
            return block ? block.bytes : null;
        } catch (e) {
            console.error("Failed to get blob", cidStr, e);
            return null;
        }
    };

    return { posts, getBlob };
}

import { CarReader } from '@ipld/car';
import { decode } from '@ipld/dag-cbor';
import { CID } from 'multiformats/cid';
import type { BskyEmbed, BskyFacet, BskyPostRecord, BskyLikeRecord } from '../types/bsky';


export interface BskyPost {
    uri: string;
    cid: string;
    text: string;
    createdAt: string;
    embed?: BskyEmbed;
    facets?: BskyFacet[];
    likeCount?: number; // Added like count
    [key: string]: unknown;
}

export async function parseCarFile(buffer: ArrayBuffer, publicDid?: string): Promise<{ posts: BskyPost[]; getBlob: (cidStr: string) => Promise<Uint8Array | null>; handle?: string; did?: string; }> {
    const reader = await CarReader.fromBytes(new Uint8Array(buffer));
    const posts: BskyPost[] = [];
    const cidToRkey = new Map<string, string>();
    const likes: BskyLikeRecord[] = [];
    const textDecoder = new TextDecoder();
    let handle: string | undefined = undefined;
    let did: string | undefined = undefined;

    // Check roots for repo commit information
    const roots = await reader.getRoots();
    if (roots && roots.length > 0) {
        try {
            const rootBlock = await reader.get(roots[0]);
            if (rootBlock) {
                const rootData = decode(rootBlock.bytes) as { did?: string;[key: string]: unknown };
                if (rootData && typeof rootData.did === 'string') {
                    did = rootData.did;
                }
            }
        } catch {
            // Ignore
        }
    }

    for await (const { cid, bytes } of reader.blocks()) {
        try {
            const decoded = decode(bytes) as { $type?: string; handle?: string;[key: string]: unknown };

            // Check for MST Node
            if (decoded?.e && Array.isArray(decoded.e)) {
                let lastKey = "";
                for (const entry of decoded.e) {
                    // entry.k is raw bytes (Uint8Array)
                    // keys are prefix-compressed relative to the previous key in the node
                    const keySuffix = textDecoder.decode(entry.k);
                    const prefixLen = entry.p || 0;
                    const fullKey = lastKey.slice(0, prefixLen) + keySuffix;
                    lastKey = fullKey;

                    if (fullKey.startsWith('app.bsky.feed.post/')) {
                        const rkey = fullKey.split('/')[1];
                        // entry.v is the CID of the record
                        const recordCid = entry.v.toString();
                        cidToRkey.set(recordCid, rkey);
                    }
                }
            }
            if (decoded.$type) {
                if (decoded.$type === 'app.bsky.feed.post') {
                    const record = decoded as BskyPostRecord;
                    posts.push({
                        uri: `at://${did}/${cid.toString()}`, // construct URI if possible, or use CID placeholder
                        cid: cid.toString(),
                        text: record.text,
                        createdAt: record.createdAt,
                        embed: record.embed,
                        facets: record.facets,
                    });
                } else if (decoded.$type === 'app.bsky.feed.like') {
                    likes.push(decoded as BskyLikeRecord);
                } else if (decoded.$type === 'app.bsky.actor.profile') {
                    if (typeof decoded.handle === 'string') {
                        handle = decoded.handle;
                    }
                }
            }
        } catch {
            // Ignore decode errors
        }
    }

    // Assign rkeys to posts
    for (const post of posts) {
        if (cidToRkey.has(post.cid)) {
            post.rkey = cidToRkey.get(post.cid);
            post.uri = `at://${publicDid}/app.bsky.feed.post/${post.rkey}`;
        }
    }

    // Count likes for each post
    const likeCounts = new Map<string, number>();
    for (const like of likes) {
        const subjectUri = like.subject?.uri;
        if (subjectUri) {
            likeCounts.set(subjectUri, (likeCounts.get(subjectUri) || 0) + 1);
        }
    }

    // Assign like counts to posts
    for (const post of posts) {
        if (post.uri && likeCounts.has(post.uri)) {
            post.likeCount = likeCounts.get(post.uri);
        }
    }

    // Sort by date descending
    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const getBlob = async (cidStr: string): Promise<Uint8Array | null> => {
        try {
            const cid = CID.parse(cidStr);
            const block = await reader.get(cid);
            if (block) {
                return block.bytes;
            } else {
                // Fallback to network if DID provided
                if (did) {
                    try {
                        const response = await fetch(`https://bsky.social/xrpc/com.atproto.sync.getBlob?did=${did}&cid=${cidStr}`);
                        if (response.ok) {
                            const buffer = await response.arrayBuffer();
                            return new Uint8Array(buffer);
                        }
                    } catch (netErr) {
                        console.error(`[getBlob] Network error during fallback`, netErr);
                    }
                }
                return null;
            }
        } catch (e) {
            console.error("Failed to get blob", cidStr, e);
            return null;
        }
    };

    // If handle is not found in the CAR file, try to resolve it from the DID
    if (!handle && did) {
        try {
            const response = await fetch(`https://bsky.social/xrpc/com.atproto.repo.describeRepo?repo=${did}`);
            if (response.ok) {
                const data = await response.json();
                if (data.handle) {
                    handle = data.handle;
                }
            }
        } catch (e) {
            console.error('Failed to resolve handle from DID', e);
        }
    }

    return { posts, getBlob, handle, did };
}

interface IpldLink {
    '/': string;
}

export function extractCid(ref: unknown): string | null {
    if (!ref) return null;
    if (typeof ref === 'string') return ref;

    // Check for standard IPLD Link { "/": "cid" }
    if (typeof ref === 'object' && ref !== null && '/' in ref) {
        const link = ref as IpldLink;
        if (typeof link['/'] === 'string') {
            return link['/'];
        }
    }

    // CID as byte array or object with bytes
    try {
        // If it's a CID object from multiformats, it might have .bytes 
        if (typeof ref === 'object' && ref !== null && 'bytes' in ref) {
            const withBytes = ref as { bytes: Uint8Array };
            if (withBytes.bytes instanceof Uint8Array) {
                const cid = CID.decode(withBytes.bytes);
                return cid.toString();
            }
        }
        // If it's a raw Uint8Array
        if (ref instanceof Uint8Array) {
            const cid = CID.decode(ref);
            return cid.toString();
        }
    } catch {
        // ignore decoding errors
    }

    // Check for CID object (check for .toString or .asCID)
    try {
        // Fallback for objects behave like Uint8Array (e.g. from some parsers)
        if (Array.isArray(ref)) {
            const bytes = new Uint8Array(ref as number[]);
            const cid = CID.decode(bytes);
            return cid.toString();
        }

        if (typeof ref === 'object' && ref !== null && 'length' in ref && '0' in ref) {
            const arrayLike = ref as ArrayLike<number>;
            if (typeof arrayLike.length === 'number' && typeof arrayLike[0] === 'number') {
                const bytes = new Uint8Array(Array.from(arrayLike));
                const cid = CID.decode(bytes);
                return cid.toString();
            }
        }

        // CID class instance
        if (typeof ref === 'object' && ref !== null && 'toString' in ref && typeof (ref as { toString: () => string }).toString === 'function') {
            const str = (ref as { toString: () => string }).toString();
            if (str.startsWith('b')) return str;
        }

    } catch {
        // ignore decoding errors
    }

    // Fallback to toString if it looks like a CID string (b...)
    if (ref && typeof ref === 'object' && 'toString' in ref && typeof (ref as { toString: () => string }).toString === 'function') {
        const str = (ref as { toString: () => string }).toString();
        // Basic multibase check (base32 starts with b)
        if (str.startsWith('b') && str.length > 10) {
            return str;
        }

        // Check for comma-separated byte string (Uint8Array toString behavior)
        if (str.includes(',') && /^[0-9,]+$/.test(str)) {
            try {
                const bytes = new Uint8Array(str.split(',').map(Number));
                const cid = CID.decode(bytes);
                return cid.toString();
            } catch {
                // ignore
            }
        }
    }

    return null;
}

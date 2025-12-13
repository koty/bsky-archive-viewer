import { CarReader } from '@ipld/car';
import { decode } from '@ipld/dag-cbor';
import fs from 'fs';
import { CID } from 'multiformats/cid';

async function inspect(targetRkey: string) {
    const buffer = fs.readFileSync('public/repo.car');
    const reader = await CarReader.fromBytes(buffer);
    const textDecoder = new TextDecoder();

    let foundCid = null;

    console.log(`Searching for RKey: ${targetRkey}...`);

    for await (const { cid, bytes } of reader.blocks()) {
        try {
            const decoded = decode(bytes) as any;
            if (decoded?.e && Array.isArray(decoded.e)) {
                let lastKey = "";
                for (const entry of decoded.e) {
                    const keySuffix = textDecoder.decode(entry.k);
                    const prefixLen = entry.p || 0;
                    const fullKey = lastKey.slice(0, prefixLen) + keySuffix;
                    lastKey = fullKey;

                    if (fullKey.endsWith(targetRkey)) {
                        console.log(`Found match in MST! Key: ${fullKey}`);
                        foundCid = entry.v;
                        break;
                    }
                }
            }
        } catch (e) { }
        if (foundCid) break;
    }

    if (!foundCid) {
        console.log('Post not found in MST.');
        return;
    }

    console.log(`Post CID: ${foundCid.toString()}`);

    const postBlock = await reader.get(foundCid);
    if (postBlock) {
        const post = decode(postBlock.bytes) as any;
        console.log('--- Post Content ---');
        console.log(JSON.stringify(post, null, 2));

        if (post.embed && post.embed.images) {
            for (const img of post.embed.images) {
                const blobRef = img.image.ref;
                let cidStr = "";

                // Robust CID extraction
                if (typeof blobRef === 'string') {
                    cidStr = blobRef;
                } else if (blobRef instanceof Uint8Array) {
                    // It's a raw byte array CID
                    try {
                        const cid = CID.decode(blobRef);
                        cidStr = cid.toString();
                    } catch (e) {
                        console.error("Failed to decode Uint8Array CID", e);
                    }
                } else if (blobRef['/']) {
                    cidStr = blobRef['/'];
                } else if (blobRef.$link) {
                    cidStr = blobRef.$link;
                } else if (blobRef.toString) {
                    const str = blobRef.toString();
                    if (str.startsWith('b')) {
                        cidStr = str;
                    } else if (str.includes(',')) {
                        // "1,85,18..."
                        try {
                            const bytes = new Uint8Array(str.split(',').map(Number));
                            const cid = CID.decode(bytes);
                            cidStr = cid.toString();
                        } catch (e) {
                            cidStr = str;
                        }
                    } else if (blobRef.bytes) {
                        try {
                            const cid = CID.decode(blobRef.bytes);
                            cidStr = cid.toString();
                        } catch (e) {
                            cidStr = str;
                        }
                    } else {
                        // If it's an object that stringifies to "1,85...", treat it as array-like
                        // But mostly likely it fell into the Uint8Array check above.
                        cidStr = str;
                    }
                }

                console.log(`Checking blob: ${cidStr}`);

                try {
                    const cid = CID.parse(cidStr);
                    const block = await reader.get(cid);
                    if (block) {
                        console.log(`Blob FOUND. Size: ${block.bytes.length}`);
                    } else {
                        // Try v0 vs v1 mismatch?
                        console.log(`Blob NOT FOUND in CAR.`);
                    }
                } catch (e) {
                    console.error(`Error fetching blob: ${e}`);
                }
            }
        }
    } else {
        console.log('Post block not found.');
    }
}

inspect('3lovgnpbyjc2x').catch(console.error);

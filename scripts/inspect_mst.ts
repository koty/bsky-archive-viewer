import { CarReader } from '@ipld/car';
import { decode } from '@ipld/dag-cbor';
import fs from 'fs';

async function inspect() {
    const buffer = fs.readFileSync('public/repo.car');
    const reader = await CarReader.fromBytes(buffer);

    let postCount = 0;
    let mstNodeCount = 0;

    // for await (const { cid: _cid, bytes } of reader.blocks()) {
    for await (const { bytes } of reader.blocks()) {
        try {
            const decoded = decode(bytes);

            // Check for Post
            if (decoded?.$type === 'app.bsky.feed.post') {
                postCount++;
                if (postCount === 1) {
                    console.log('--- Sample Post ---');
                    console.log(decoded);
                }
            }
            // Check for MST Node (heuristic)
            else if (decoded?.e && Array.isArray(decoded.e)) {
                mstNodeCount++;
                if (mstNodeCount === 1) {
                    console.log('--- Sample MST Node ---');
                    console.log(JSON.stringify(decoded, null, 2));
                }
            }
        } catch (_e) {
            // ignore
        }
    }
    console.log(`Found ${postCount} posts and ${mstNodeCount} potential MST nodes.`);
}

inspect().catch(console.error);

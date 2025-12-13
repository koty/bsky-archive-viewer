import { CarReader } from '@ipld/car';
import { decode } from '@ipld/dag-cbor';
import fs from 'fs';

async function run() {
    const buffer = fs.readFileSync('public/repo.car');
    const reader = await CarReader.fromBytes(new Uint8Array(buffer));

    for await (const { bytes } of reader.blocks()) {
        try {
            const decoded = decode(bytes);
            if (decoded && decoded.$type === 'app.bsky.feed.post' && decoded.embed) {
                if (decoded.embed.$type === 'app.bsky.embed.external') {
                    console.log("CONFIRMED: OGP data found (external embed)");
                    console.log(JSON.stringify(decoded.embed, null, 2));
                    process.exit(0);
                }
            }
        } catch (e) { }
    }
    console.log("No external embeds found.");
}
run();

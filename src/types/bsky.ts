export interface BskyImage {
    image: {
        ref: {
            $link?: string;
            toString?: () => string;
        } | string;
    };
    alt: string;
    aspectRatio?: {
        width: number;
        height: number;
    };
}

export interface BskyEmbedImages {
    $type: 'app.bsky.embed.images';
    images: BskyImage[];
}

export interface BskyEmbedExternal {
    $type: 'app.bsky.embed.external';
    external: {
        uri: string;
        title: string;
        description: string;
        thumb?: {
            ref: {
                $link?: string;
                toString?: () => string;
            } | string;
        };
    };
}

export interface BskyEmbedRecord {
    $type: 'app.bsky.embed.record';
    record: {
        cid: string;
        uri: string;
    };
}

export interface BskyEmbedRecordWithMedia {
    $type: 'app.bsky.embed.recordWithMedia';
    media: BskyEmbedImages | BskyEmbedExternal;
    record: BskyEmbedRecord;
}

export type BskyEmbed = BskyEmbedImages | BskyEmbedExternal | BskyEmbedRecord | BskyEmbedRecordWithMedia;

export interface BskyFacetFeature {
    $type: string;
    uri?: string;
    tag?: string;
    did?: string;
    [key: string]: unknown;
}

export interface BskyFacet {
    index: {
        byteStart: number;
        byteEnd: number;
    };
    features: BskyFacetFeature[];
}

export interface BskyAuthor {
    did: string;
    handle?: string;
    displayName?: string;
    avatar?: string;
}

export interface BskyLikeRecord {
    subject: {
        uri: string;
        cid: string;
    };
    createdAt: string;
    [key: string]: unknown;
}

export interface BskyPostRecord {
    text: string;
    createdAt: string;
    embed?: BskyEmbed;
    facets?: BskyFacet[];
    reply?: {
        root: { cid: string; uri: string };
        parent: { cid: string; uri: string };
    };
    [key: string]: unknown;
}

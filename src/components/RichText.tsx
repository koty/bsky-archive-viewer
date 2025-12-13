import { useMemo } from 'react';
import type { ReactNode } from 'react';

import type { BskyFacet } from '../types/bsky';

interface RichTextProps { text: string; facets?: BskyFacet[] }

const RichText = ({ text, facets }: RichTextProps) => {
    const segments = useMemo(() => {
        if (!facets || facets.length === 0) {
            return [text];
        }

        const encoder = new TextEncoder();
        const decoder = new TextDecoder();
        const bytes = encoder.encode(text);

        // Sort facets by byte start index just in case
        const sortedFacets = [...facets].sort((a, b) => a.index.byteStart - b.index.byteStart);

        const result: (string | ReactNode)[] = [];
        let currentByteIndex = 0;

        sortedFacets.forEach((facet, i) => {
            const { byteStart, byteEnd } = facet.index;

            // Text before facet
            if (currentByteIndex < byteStart) {
                result.push(decoder.decode(bytes.slice(currentByteIndex, byteStart)));
            }

            // Facet feature
            const facetBytes = bytes.slice(byteStart, byteEnd);
            const facetText = decoder.decode(facetBytes);

            const linkFeature = facet.features.find(f => f.$type === 'app.bsky.richtext.facet#link');
            // Potential future support for mentions/tags:
            // const mentionFeature = facet.features.find((f: any) => f.$type === 'app.bsky.richtext.facet#mention');

            if (linkFeature) {
                result.push(
                    <a key={i} href={linkFeature.uri} target="_blank" rel="noopener noreferrer" style={{ color: '#535bf2' }}>
                        {facetText}
                    </a>
                );
            } else {
                // Fallback for unknown facets
                result.push(facetText);
            }

            currentByteIndex = byteEnd;
        });

        // Remaining text
        if (currentByteIndex < bytes.length) {
            result.push(decoder.decode(bytes.slice(currentByteIndex)));
        }

        return result;
    }, [text, facets]);

    return <>{segments}</>;
};

export default RichText;

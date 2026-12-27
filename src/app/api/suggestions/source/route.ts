import { NextRequest, NextResponse } from 'next/server';
import { SourceDetailsResponse } from '@/app/types/suggestion';

const WP_OEMBED_ENDPOINT= `https://eurovoix.com/wp-json/oembed/1.0/embed?url=`;

export async function GET(request: NextRequest): Promise<NextResponse<SourceDetailsResponse>> {
    const searchParams = request.nextUrl.searchParams;
    const articleUrl = searchParams.get('articleUrl');

    if (articleUrl == null) {
        return NextResponse.json({error: {error: 'BadRequest', message: 'No articleUrl was provided'}}, {status: 400});
    }

    const oEmbedUrl = `${WP_OEMBED_ENDPOINT}${articleUrl}`;
    let response: string | undefined;

    try {
        return await fetch(oEmbedUrl, { headers: { accept: 'application/json' } }).then(async (res: Response) => {
            const json: Record<'title' | 'description' | 'thumbnail_url', string> = await res.json();
            response = JSON.stringify(json);
            if (!json) {
                console.error(`Unable to parse oEmbed JSON response for article ${articleUrl} - json() returned undefined`);
                return NextResponse.json({error: {error: 'InternalServerError', message: 'Unable to parse oEmbed JSON res'}}, {status: 500});
            } else {
                const title = json['title'];
                const description = json['description'];
                const imageLink = json['thumbnail_url'];
                return NextResponse.json({
                    data: {
                        title: title,
                        description: description,
                        image: imageLink
                    }
                });
            }
        });
    } catch (error) {
        console.error(error);
        console.log(`Fetched response: ${response?.substring(0, 3000)}`);
        return NextResponse.json({error: {error: 'InternalServerError', message: 'Something strange happened, check server logs'}}, {status: 500});
    }
}
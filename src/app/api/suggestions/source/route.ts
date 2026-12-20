import { NextRequest, NextResponse } from 'next/server';
import { SourceDetailsResponse } from '@/app/types/suggestion';
import { JSDOM } from 'jsdom';

export async function GET(request: NextRequest): Promise<NextResponse<SourceDetailsResponse>> {
    const searchParams = request.nextUrl.searchParams;
    const articleUrl = searchParams.get('articleUrl');

    if (articleUrl == null) {
        return NextResponse.json({error: {error: 'BadRequest', message: 'No articleUrl was provided'}}, {status: 400});
    }

    let html: string | undefined;

    const forwardedHeaders = new Headers(request.headers);
    forwardedHeaders.delete('host');
    forwardedHeaders.delete('connection');
    forwardedHeaders.delete('content-length');

    try {
        return await fetch(articleUrl, { headers: forwardedHeaders }).then(async (response: Response) => {
            html = await response.text();
            const dom = new JSDOM(html);
            if (dom == null) {
                console.error(`Unable to parse DOM for URL ${articleUrl} - new JSDOM returned null`);
                return NextResponse.json({error: {error: 'InternalServerError', message: 'Unable to parse DOM'}}, {status: 500});
            } else {
                const title = (dom.window.document.querySelector('meta[property="og:title"]') as HTMLMetaElement).content;
                const description = (dom.window.document.querySelector('meta[property="og:description"]') as HTMLMetaElement).content;
                const imageLink = (dom.window.document.querySelector('meta[property="og:image"]') as HTMLMetaElement).content;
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
        console.log(forwardedHeaders);
        console.log(`Fetched HTML: ${html?.substring(0, 3000)}`);
        return NextResponse.json({error: {error: 'InternalServerError', message: 'Something strange happened, check server logs'}}, {status: 500});
    }
}
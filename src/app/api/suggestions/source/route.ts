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
    forwardedHeaders.delete('cookie');
    forwardedHeaders.delete('set-cookie');
    forwardedHeaders.set('accept', 'text/html; charset=utf-8');

    const headers = new Headers({
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'User-Agent': request.headers.get('user-agent'),
    } as Record<string, string>);

    try {
        return await fetch(articleUrl, { headers: headers }).then(async (response: Response) => {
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
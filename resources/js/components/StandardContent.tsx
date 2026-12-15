import PdfViewer from './PdfViewer';
import type { StandardVersion } from '../types';

export default function StandardContent({ version }: { version: StandardVersion }) {
    if (version.content_type === 'pdf') {
        return <PdfViewer url={`/media/standard-versions/${version.id}`} title={version.version_no} />;
    }

    return (
        <div
            className="prose-hub"
            // Body HTML is sanitized on the server with a strict allow-list before it is stored.
            dangerouslySetInnerHTML={{ __html: version.body_html ?? '<p>暂无正文内容。</p>' }}
        />
    );
}

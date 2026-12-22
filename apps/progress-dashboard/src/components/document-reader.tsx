import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowUpRight, CircleAlert, LoaderCircle } from 'lucide-react';
import { fullDate } from '@/lib/format';
import type { Document, Project } from '@/types';

export default function DocumentReader({ project, id, openDocument }: { project: Project; id: string; openDocument: (id: string) => void }) {
  const [state, setState] = useState<{ document?: Document; error?: string }>({});
  const modifiedAt = project.documents.find(document => document.id === id)?.modifiedAt;
  useEffect(() => {
    const controller = new AbortController(); setState({});
    fetch(`/api/projects/${project.id}/documents/${id}`, { signal: controller.signal }).then(async response => { if (!response.ok) throw new Error('This research record could not be loaded.'); return response.json(); }).then(document => setState({ document })).catch(error => { if (!controller.signal.aborted) setState({ error: error.message }); });
    return () => controller.abort();
  }, [project.id, id, modifiedAt]);
  if (state.error) return <div role="alert" className="empty-inline"><CircleAlert /><p>{state.error}</p></div>;
  if (!state.document) return <div className="reader-loading" role="status"><LoaderCircle className="spin" />Loading research record…</div>;
  const current = state.document;
  return <><div className="document-meta"><span>{current.kind}</span><time dateTime={current.modifiedAt}>{fullDate(current.modifiedAt)} PT</time></div><article className="markdown"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    a({ href, children }) {
      if (!href) return <span>{children}</span>;
      if (/^https?:\/\//i.test(href)) return <a href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={12} aria-hidden="true" /></a>;
      const base = current.path.split('/').slice(0, -1);
      for (const segment of href.split('#')[0].split('/')) { if (segment === '..') base.pop(); else if (segment && segment !== '.') base.push(segment); }
      const linked = project.documents.find(doc => doc.path === base.join('/'));
      return linked ? <button type="button" className="text-link" onClick={() => openDocument(linked.id)}>{children}</button> : <span className="unavailable-reference" title="This file is outside the public research reader">{children}</span>;
    },
    img({ alt }) { return <span className="unavailable-reference">[Image reference: {alt || 'capture'}; private captures stay outside this dashboard]</span>; },
    pre({ children }) { return <pre tabIndex={0}>{children}</pre>; },
  }}>{current.content}</ReactMarkdown></article></>;
}


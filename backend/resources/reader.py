import os
import re
import html
import base64
import mimetypes
import docx
from docx.document import Document as DocxDocument
from docx.oxml.table import CT_Tbl
from docx.oxml.text.paragraph import CT_P
from docx.table import Table
from docx.text.paragraph import Paragraph


MIME_BY_EXT = {
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.doc': 'application/msword',
}


def get_mime_type(file_path):
    ext = os.path.splitext(file_path)[1].lower()
    if ext in MIME_BY_EXT:
        return MIME_BY_EXT[ext]
    guessed, _ = mimetypes.guess_type(file_path)
    return guessed or 'application/octet-stream'


def _iter_block_items(parent):
    """
    Yields Paragraph and Table objects in exact document body order.
    """
    if isinstance(parent, DocxDocument):
        parent_elm = parent.element.body
    else:
        parent_elm = parent._tc

    for child in parent_elm.iterchildren():
        if isinstance(child, CT_P):
            yield Paragraph(child, parent)
        elif isinstance(child, CT_Tbl):
            yield Table(child, parent)


def _extract_run_images(run, doc_part):
    """
    Extracts any inline images inside a run as base64 <img> tags.
    """
    imgs = []
    try:
        blips = run._element.xpath('.//*[local-name()="blip"]')
        for blip in blips:
            embed_id = blip.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed')
            if not embed_id or embed_id not in doc_part.related_parts:
                continue
            img_part = doc_part.related_parts[embed_id]
            content_type = getattr(img_part, 'content_type', 'image/png')
            b64 = base64.b64encode(img_part.blob).decode('ascii')
            imgs.append(f'<img class="doc-img" src="data:{content_type};base64,{b64}" alt="Document figure" />')
    except Exception:
        pass
    return ''.join(imgs)


def _render_paragraph_html(paragraph, doc_part):
    parts = []
    for run in paragraph.runs:
        img_html = _extract_run_images(run, doc_part)
        if img_html:
            parts.append(img_html)
        text = html.escape(run.text or '')
        if not text:
            continue
        text = text.replace('\n', '<br/>')
        if run.bold:
            text = f'<strong>{text}</strong>'
        if run.italic:
            text = f'<em>{text}</em>'
        if run.underline:
            text = f'<u>{text}</u>'
        parts.append(text)

    inner = ''.join(parts).strip()
    if not inner:
        raw = html.escape((paragraph.text or '').strip())
        if not raw:
            return ''
        inner = raw

    style_name = (paragraph.style.name or '').lower() if paragraph.style else ''
    align_css = ''
    if paragraph.alignment is not None:
        align_map = {0: 'left', 1: 'center', 2: 'right', 3: 'justify'}
        al = align_map.get(int(paragraph.alignment), '')
        if al:
            align_css = f' style="text-align:{al};"'

    plain = (paragraph.text or '').strip()
    if 'heading 1' in style_name or 'title' in style_name:
        return f'<h1{align_css}>{inner}</h1>'
    if 'heading 2' in style_name or 'subtitle' in style_name:
        return f'<h2{align_css}>{inner}</h2>'
    if 'heading' in style_name or (len(plain) <= 85 and plain.isupper() and len(plain) >= 4):
        return f'<h3{align_css}>{inner}</h3>'
    if 'list' in style_name:
        return f'<p class="list-item"{align_css}>&bull; {inner}</p>'
    return f'<p{align_css}>{inner}</p>'


def _render_table_html(table, doc_part):
    rows_html = []
    for r_idx, row in enumerate(table.rows):
        cells_html = []
        tag = 'th' if r_idx == 0 else 'td'
        for cell in row.cells:
            cell_parts = []
            for p in cell.paragraphs:
                txt = html.escape((p.text or '').strip())
                if txt:
                    cell_parts.append(txt)
            cell_content = '<br/>'.join(cell_parts) or '&nbsp;'
            cells_html.append(f'<{tag}>{cell_content}</{tag}>')
        if cells_html:
            rows_html.append(f'<tr>{"".join(cells_html)}</tr>')
    if not rows_html:
        return ''
    return f'<div class="table-wrap"><table>{"".join(rows_html)}</table></div>'


def _wrap_paper_html(body_html, title='', subtitle='', dark=False):
    bg = '#0B1326' if dark else '#EEF2F6'
    paper_bg = '#151E32' if dark else '#FFFFFF'
    paper_border = '#26334D' if dark else '#DCE3EC'
    text_color = '#E2E8F0' if dark else '#111827'
    muted = '#94A3B8' if dark else '#64748B'
    accent = '#34D399' if dark else '#00503A'
    th_bg = '#1E293B' if dark else '#E6F4EA'
    td_border = '#334155' if dark else '#CBD5E1'

    safe_title = html.escape(title or 'Document Reader')
    safe_sub = html.escape(subtitle or '')

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
<title>{safe_title}</title>
<style>
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0;
    padding: 12px 10px 28px;
    background: {bg};
    color: {text_color};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif;
    font-size: 14.5px;
    line-height: 1.62;
    -webkit-text-size-adjust: 100%;
  }}
  .paper {{
    max-width: 780px;
    margin: 0 auto;
    background: {paper_bg};
    border: 1px solid {paper_border};
    border-radius: 10px;
    padding: 20px 18px 28px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.08);
  }}
  .doc-banner {{
    border-bottom: 2px solid {accent};
    padding-bottom: 10px;
    margin-bottom: 16px;
  }}
  .doc-banner-title {{
    font-size: 15px;
    font-weight: 800;
    color: {accent};
    margin: 0 0 2px;
  }}
  .doc-banner-sub {{
    font-size: 11.5px;
    color: {muted};
    margin: 0;
  }}
  h1 {{ font-size: 18px; color: {accent}; margin: 16px 0 8px; line-height: 1.3; }}
  h2 {{ font-size: 16px; color: {accent}; margin: 14px 0 6px; line-height: 1.35; }}
  h3 {{ font-size: 14.5px; color: {accent}; margin: 12px 0 6px; line-height: 1.35; }}
  p {{ margin: 0 0 9px; word-wrap: break-word; }}
  p.list-item {{ padding-left: 14px; text-indent: -10px; }}
  .doc-img {{
    display: block;
    max-width: 100%;
    height: auto;
    margin: 10px auto;
    border-radius: 6px;
    background: #FFFFFF;
    padding: 4px;
  }}
  .table-wrap {{
    width: 100%;
    overflow-x: auto;
    margin: 12px 0;
    -webkit-overflow-scrolling: touch;
  }}
  table {{
    width: 100%;
    border-collapse: collapse;
    font-size: 12.5px;
    line-height: 1.45;
  }}
  th, td {{
    border: 1px solid {td_border};
    padding: 7px 8px;
    text-align: left;
    vertical-align: top;
  }}
  th {{
    background: {th_bg};
    color: {accent};
    font-weight: 700;
  }}
</style>
</head>
<body>
  <article class="paper">
    <header class="doc-banner">
      <div class="doc-banner-title">{safe_title}</div>
      <div class="doc-banner-sub">{safe_sub}</div>
    </header>
    {body_html}
  </article>
</body>
</html>"""


def _build_pdf_reader_html(file_path, title='', subtitle='', file_url='', dark=False):
    bg = '#0B1326' if dark else '#1E293B'
    bar_bg = '#151E32' if dark else '#0F172A'
    text_color = '#F8FAFC'
    safe_title = html.escape(title or 'PDF Reader')

    # Embed PDF bytes as base64 (avoids all CORS/auth issues in Android/iOS WebView)
    b64_data = ''
    try:
        if os.path.getsize(file_path) <= 8 * 1024 * 1024:
            with open(file_path, 'rb') as f:
                b64_data = base64.b64encode(f.read()).decode('ascii')
    except Exception:
        b64_data = ''

    source_js = (
        f'const pdfBase64 = "{b64_data}";'
        if b64_data
        else f'const pdfBase64 = ""; const pdfUrl = {repr(file_url or "")};'
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
<title>{safe_title}</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js" onerror="var s=document.createElement('script');s.src='https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';document.head.appendChild(s);"></script>
<style>
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0;
    background: {bg};
    color: {text_color};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }}
  .toolbar {{
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    background: {bar_bg};
    border-bottom: 1px solid rgba(255,255,255,0.12);
    font-size: 12px;
  }}
  .zoom-group {{
    display: flex;
    align-items: center;
    gap: 6px;
  }}
  .btn {{
    background: rgba(255,255,255,0.14);
    color: #fff;
    border: none;
    border-radius: 6px;
    padding: 5px 10px;
    font-weight: 700;
    font-size: 13px;
  }}
  #pages {{
    padding: 12px 8px 28px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }}
  .page-wrap {{
    background: #fff;
    border-radius: 6px;
    overflow: hidden;
    box-shadow: 0 4px 16px rgba(0,0,0,0.35);
    max-width: 100%;
  }}
  canvas {{
    display: block;
    max-width: 100%;
    height: auto;
  }}
  .page-label {{
    text-align: center;
    font-size: 11px;
    color: #94A3B8;
    margin-top: 4px;
  }}
  #status {{
    text-align: center;
    padding: 36px 16px;
    font-size: 13px;
    color: #CBD5E1;
  }}
</style>
</head>
<body>
  <div class="toolbar">
    <span id="pageCount">Loading PDF...</span>
    <div class="zoom-group">
      <button class="btn" onclick="changeZoom(-0.2)">−</button>
      <span id="zoomLabel">100%</span>
      <button class="btn" onclick="changeZoom(0.2)">+</button>
    </div>
  </div>
  <div id="status">Rendering PDF pages...</div>
  <div id="pages"></div>

<script>
  {source_js}
  let pdfDoc = null;
  let zoomFactor = 1.0;

  function base64ToUint8Array(b64) {{
    const raw = atob(b64);
    const arr = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }}

  async function renderAllPages() {{
    if (!pdfDoc) return;
    const container = document.getElementById('pages');
    container.innerHTML = '';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetWidth = Math.max(window.innerWidth - 20, 300) * zoomFactor;

    for (let num = 1; num <= pdfDoc.numPages; num++) {{
      const page = await pdfDoc.getPage(num);
      const baseViewport = page.getViewport({{ scale: 1 }});
      const scale = (targetWidth / baseViewport.width);
      const viewport = page.getViewport({{ scale: scale * dpr }});

      const wrap = document.createElement('div');
      wrap.className = 'page-wrap';
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = (viewport.width / dpr) + 'px';
      canvas.style.height = (viewport.height / dpr) + 'px';
      wrap.appendChild(canvas);

      const label = document.createElement('div');
      label.className = 'page-label';
      label.textContent = 'Page ' + num + ' of ' + pdfDoc.numPages;

      container.appendChild(wrap);
      container.appendChild(label);

      await page.render({{
        canvasContext: canvas.getContext('2d'),
        viewport: viewport
      }}).promise;
    }}
  }}

  function changeZoom(delta) {{
    zoomFactor = Math.min(2.2, Math.max(0.6, +(zoomFactor + delta).toFixed(1)));
    document.getElementById('zoomLabel').textContent = Math.round(zoomFactor * 100) + '%';
    renderAllPages();
  }}

  (async function init() {{
    try {{
      if (typeof pdfjsLib === 'undefined') {{
        document.getElementById('status').textContent = 'PDF viewer library unavailable offline. Tap Download below to save the PDF.';
        return;
      }}
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const loadingTask = pdfBase64
        ? pdfjsLib.getDocument({{ data: base64ToUint8Array(pdfBase64) }})
        : pdfjsLib.getDocument(pdfUrl);
      pdfDoc = await loadingTask.promise;
      document.getElementById('status').style.display = 'none';
      document.getElementById('pageCount').textContent = pdfDoc.numPages + ' Page' + (pdfDoc.numPages === 1 ? '' : 's');
      await renderAllPages();
    }} catch (err) {{
      document.getElementById('status').textContent = 'Could not render PDF preview. Tap Download below to save the original PDF.';
    }}
  }})();
</script>
</body>
</html>"""


def build_document_reader_payload(file_path, title='', subtitle='', file_url='', dark=False):
    """
    Produces a rich, WebView-compatible HTML reader payload for .docx, .pdf, and .doc files.
    """
    ext = os.path.splitext(file_path)[1].lower()
    mime_type = get_mime_type(file_path)

    if ext == '.pdf':
        return {
            'file_type': 'pdf',
            'mime_type': mime_type,
            'html': _build_pdf_reader_html(file_path, title=title, subtitle=subtitle, file_url=file_url, dark=dark),
        }

    if ext == '.docx':
        chunks = []
        try:
            doc = docx.Document(file_path)
            for item in _iter_block_items(doc):
                if isinstance(item, Paragraph):
                    frag = _render_paragraph_html(item, doc.part)
                else:
                    frag = _render_table_html(item, doc.part)
                if frag:
                    chunks.append(frag)
        except Exception:
            chunks = ['<p>Unable to parse this Word document preview. Tap Download below to save the file.</p>']
        body_html = '\n'.join(chunks) or '<p>Document appears empty. Tap Download below to save the file.</p>'
        return {
            'file_type': 'docx',
            'mime_type': mime_type,
            'html': _wrap_paper_html(body_html, title=title, subtitle=subtitle, dark=dark),
        }

    if ext == '.doc':
        chunks = []
        try:
            raw = open(file_path, 'rb').read()
            runs = re.findall(rb'[A-Za-z0-9][A-Za-z0-9 ,.;:()/\-\?\'"\n]{12,}', raw)
            seen = set()
            for r in runs:
                txt = r.decode('latin-1', errors='ignore').strip()
                txt = re.sub(r'\s+', ' ', txt)
                if len(txt) < 15 or txt in seen:
                    continue
                if any(noise in txt for noise in ('Microsoft', 'Normal.dot', 'Times New Roman', 'Calibri', 'Word.Document', 'Root Entry')):
                    continue
                seen.add(txt)
                chunks.append(f'<p>{html.escape(txt)}</p>')
                if len(chunks) >= 200:
                    break
        except Exception:
            pass
        body_html = '\n'.join(chunks) or '<p>Legacy Word (.doc) preview unavailable. Tap Download below to save the file.</p>'
        return {
            'file_type': 'doc',
            'mime_type': mime_type,
            'html': _wrap_paper_html(body_html, title=title, subtitle=subtitle, dark=dark),
        }

    return {
        'file_type': ext.lstrip('.') or 'file',
        'mime_type': mime_type,
        'html': _wrap_paper_html('<p>Preview is not supported for this file type. Tap Download below to save it.</p>', title=title, subtitle=subtitle, dark=dark),
    }

import re, html, json

s = open('nhis.html', encoding='utf-8').read()
start = s.find('<!-- 장 -->')
body = s[start:]

def clean(t):
    t = re.sub(r'(?s)<[^>]+>', '', t)
    t = html.unescape(t)
    t = t.replace('\u00a0', ' ')
    t = re.sub(r'[ \t]+', ' ', t)
    t = re.sub(r'\s*\n\s*', ' ', t)
    return t.strip()

def article_text_seg(blk):
    """articleText div 하나의 내용을 div 중첩을 세어 정확히 잘라 낸다."""
    m = re.search(r'<div class="articleText[^"]*">', blk)
    if not m:
        return ''
    i = m.end()
    depth = 1
    for t in re.finditer(r'<div\b|</div>', blk[i:]):
        if t.group(0).startswith('</'):
            depth -= 1
        else:
            depth += 1
        if depth == 0:
            return blk[i:i + t.start()]
    return blk[i:]

pos = [m.start() for m in re.finditer(r'<div class="JO"', body)]
articles = []
for k, p in enumerate(pos):
    end = pos[k + 1] if k + 1 < len(pos) else len(body)
    blk = body[p:end]
    ch = re.search(r'<div class="chapter"[^>]*>(.*?)</div>', blk, re.S)
    if ch:
        articles.append({'type': 'chapter', 'title': clean(ch.group(1))})
        continue
    head = re.search(r'<div class="article">.*?<td>(.*?)</td>', blk, re.S)
    if not head:
        continue
    headtxt = clean(head.group(1))
    seg = article_text_seg(blk)
    seg = re.sub(r'<!--.*?-->', '', seg, flags=re.S)
    seg = re.sub(r'<div class="articleText[^"]*">', '\n@@top@@', seg)
    seg = re.sub(r'<div class="([^"]*)">', lambda m: '\n@@' + m.group(1) + '@@', seg)
    seg = re.sub(r'(?s)<[^>]+>', '', seg)
    seg = html.unescape(seg).replace('\u00a0', ' ')
    lines = []
    for raw in seg.split('\n'):
        raw = re.sub(r'[ \t]+', ' ', raw).strip()
        if not raw:
            continue
        m = re.match(r'@@([^@]+)@@\s*(.*)', raw)
        cls, text = (m.group(1), m.group(2).strip()) if m else ('?', raw)
        if text:
            lines.append({'cls': cls, 'text': text})
    articles.append({'type': 'article', 'head': headtxt, 'lines': lines})

json.dump(articles, open('law_articles.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
out = []
for a in articles:
    if a['type'] == 'chapter':
        out.append('\n## ' + a['title'])
    else:
        out.append('\n### ' + a['head'])
        for ln in a['lines']:
            out.append(ln['text'])
open('law_clean.txt', 'w', encoding='utf-8').write('\n'.join(out))
n_art = sum(1 for a in articles if a['type'] == 'article')
print('articles', n_art, 'chapters', sum(1 for a in articles if a['type'] == 'chapter'), 'lines', len(out))
print('empty', [a['head'] for a in articles if a['type'] == 'article' and not a['lines']])

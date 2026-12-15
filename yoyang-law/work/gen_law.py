#!/usr/bin/env python3
"""law_articles.json(국민건강보험공단 법령DB 추출분) → law_data.js

2026.5.26. 법률 제21690호(시행 2026.11.27.) 개정 내용을 반영한다.
 - 제6조: 제1항 제2호·제3호 신설, 제2항(국회 보고) 신설
 - 제9조제1항: "비율" → "비율(소수점 이하 다섯째자리에서 반올림한다)"
 - 제30조: 이미 반영됨(제109조제10항 및 제11항)
 - 제64조: "제91조, 제91조의2", "시효, 보험료 등 부과의 제척기간"
"""
import json, re

arts = json.load(open('law_articles.json', encoding='utf-8'))

CHAPTER_TITLE = {
    ' 장기요양요원지원센터 <신설 2016.5.29>': '제8장의2 장기요양요원지원센터',
    '제10장 심사청구 및 재심사청구 <개정 2018.12.11>': '제10장 심사청구 및 재심사청구',
}

SUM = {
 '제1장': '목적·용어정의·기본원칙. "노인등"은 65세 이상 또는 65세 미만 노인성 질병자, 장기요양급여는 6개월 이상 혼자 일상생활이 어려운 자에게 제공. 재가급여 우선 원칙, 국·공립 장기요양기관 확충 노력(2024 신설), 장기요양기본계획(5년 단위)과 3년마다 실태조사.',
 '제2장': '보험사업은 보건복지부장관이 관장, 보험자는 공단. 가입자는 국민건강보험 가입자와 같고, 장기요양보험료는 건강보험료와 통합 징수. 보험료율은 장기요양위원회 심의를 거쳐 대통령령으로 정한다.',
 '제3장': '인정 신청은 노인등인 가입자·피부양자가 공단에 신청(+의사소견서). 공단 조사 → 등급판정위원회 심의·판정(6개월 이상 기준) → 30일 이내 판정, 30일 연장 가능. 유효기간 최소 1년, 갱신은 만료 전 30일까지.',
 '제4장': '급여는 ①재가급여(방문요양·방문목욕·방문간호·주야간보호·단기보호·기타재가급여) ②시설급여 ③특별현금급여(가족요양비·특례요양비·요양병원간병비). 기타재가급여 용구에 소프트웨어 포함(2024), 통합재가서비스(2024) 규정.',
 '제5장': '장기요양인정서·개인별이용계획서 도달일부터 급여 개시, 월 한도액 범위 내 제공. 급여외행위 금지, 조사·자료요구 불응 시 급여 제한, 보험료 체납자 제한은 국민건강보험법 준용.',
 '제6장': '장기요양기관은 시·군·구청장 지정(유효기간 6년, 갱신은 90일 전). 결격사유, CCTV 설치·60일 이상 보관, 재무·회계기준, 인권교육, 장기요양요원 보호(시정신청권), 폐업·휴업 30일 전 신고, 지정취소·과징금(2억원/5배)·공표.',
 '제7장': '급여비용은 기관이 공단에 청구, 공단 심사 후 지급. 급여비용은 매년 장기요양위원회 심의를 거쳐 고시. 본인부담금(의료급여 1종 면제, 2종 등은 60% 범위 감경), 부당이득 징수와 제2차 납부의무(2025 신설), 구상권.',
 '제8장': '장기요양위원회는 보건복지부장관 소속, 위원장(보건복지부차관) 포함 16~22인, 임기 3년. 보험료율·특별현금급여 기준·급여비용 등을 심의.',
 '제8장의2': '국가·지방자치단체가 장기요양요원지원센터를 설치·운영할 수 있고, 상담·교육·건강관리 업무를 수행. 설치·운영은 지방자치단체 조례로 정한다.',
 '제9장': '관리운영기관은 공단. 공단은 자격관리, 보험료 부과·징수, 조사, 등급판정위원회 운영, 급여비용 심사·지급 등 14개 업무를 관장하고 장기요양사업은 독립회계로 운영.',
 '제10장': '공단 처분에 이의가 있으면 90일 이내(안 날부터) 심사청구, 180일 경과 시 불가 → 장기요양심사위원회(50명 이내). 그 결정에 불복하면 90일 이내 재심사청구 → 장기요양재심사위원회(20인 이내, 보건복지부장관 소속). 이후 행정소송.',
 '제11장': '국가는 장기요양보험료 예상수입액의 100분의 20을 지원. 전자문서 사용, 자료제출·보고·검사, 비밀누설 금지, 청문, 시효 준용, 소액(1건당 1,000원 미만) 처리.',
 '제12장': '3년 이하 징역/3천만원 이하 벌금(부당청구 등), 2년 이하/2천만원 이하, 1년 이하/1천만원 이하, 과태료 500만원·300만원. 양벌규정 있음.',
}

FREQ = {  # 빈출·핵심 조문
 2, 6, 9, 15, 16, 19, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 35, 37, 40, 43,
}

def clean_text(t):
    """<개정 2024.1.2> 같은 주석을 떼고, 마지막 개정 연도를 뽑는다."""
    rev = re.findall(r'(\d{4})\.\s?(\d{1,2})\.\s?(\d{1,2})', t)
    out = re.sub(r'\s*<[^>]*>', '', t)
    out = re.sub(r'\s*\[[^\]]*\]', '', out)
    out = re.sub(r'\s+', ' ', out).strip()
    return out, ('%s.%s.%s' % rev[-1] if rev else '')

def kind(cls, text):
    if re.match(r'^[①-⑳]', text):
        return 'hang'
    if re.match(r'^\d+\.', text) or re.match(r'^\d+의\d+\.', text):
        return 'ho'
    if re.match(r'^[가-힣]\.', text):
        return 'mok'
    return 'top'

def apply_2026(no, title, lines):
    """법률 제21690호(2026.5.26.) 개정 반영"""
    if no == 6:
        new = []
        for ln in lines:
            t = ln['t']
            if t.startswith('2. 연도별 장기요양기관'):
                new.append({'k': 'ho', 't': '2. 장기요양보험의 중장기 재정 전망 및 운영'})
                new.append({'k': 'ho', 't': '3. 장기요양보험료 부과체계에 관한 사항'})
                new.append({'k': 'ho', 't': '4. 연도별 장기요양기관 및 장기요양전문인력 관리 방안'})
            elif t.startswith('3. 장기요양요원의 처우'):
                new.append({'k': 'ho', 't': '5. 장기요양요원의 처우에 관한 사항'})
            elif t.startswith('4. 그 밖에 노인등의 장기요양'):
                new.append({'k': 'ho', 't': '6. 그 밖에 노인등의 장기요양에 관한 사항으로서 대통령령으로 정하는 사항'})
                new.append({'k': 'hang', 't': '② 보건복지부장관은 제1항에 따른 장기요양기본계획을 수립하는 경우 관련 사항에 대한 보고서를 작성하여 지체 없이 국회 소관 상임위원회에 보고하여야 한다.'})
            elif t.startswith('② 지방자치단체의 장'):
                new.append({'k': 'hang', 't': t.replace('②', '③', 1)})
            else:
                new.append(ln)
        return new
    if no == 9:
        return [{'k': ln['k'], 't': ln['t'].replace(
            '장기요양보험료율의 비율을 곱하여',
            '장기요양보험료율의 비율(소수점 이하 다섯째자리에서 반올림한다)을 곱하여')} for ln in lines]
    if no == 64:
        return [{'k': ln['k'], 't': ln['t']
                 .replace('제91조, 제92조', '제91조, 제91조의2, 제92조')
                 .replace('는 시효, 기간의 계산', '는 시효, 보험료 등 부과의 제척기간, 기간의 계산')} for ln in lines]
    return lines

data = {'meta': {}, 'chapters': []}
cur = None
for a in arts:
    if a['type'] == 'chapter':
        title = CHAPTER_TITLE.get(a['title'], a['title'])
        if title.strip().startswith('장기요양요원지원센터'):
            title = '제8장의2 장기요양요원지원센터'
        if '제8장의2' in title:
            key, skey = 'c8b', '제8장의2'
        else:
            mm = re.search(r'제(\d+)장', title)
            key = 'c' + mm.group(1)
            skey = '제%s장' % mm.group(1)
        cur = {'key': key, 'title': title, 'summary': SUM.get(skey, ''), 'articles': []}
        data['chapters'].append(cur)
        continue
    head = a['head']
    m = re.match(r'^제(\d+)조(?:의(\d+))?\s*\((.*)\)$', head)
    if not m:
        m2 = re.match(r'^제(\d+)조(?:의(\d+))?\s*$', head)
        if not m2:
            continue
        no, sub, title = int(m2.group(1)), m2.group(2), ''
    else:
        no, sub, title = int(m.group(1)), m.group(2), m.group(3)
    label = '제%d조' % no + ('의%s' % sub if sub else '')
    lines = []
    for ln in a['lines']:
        t, rev = clean_text(ln['text'])
        if not t or t.startswith('articleText'):
            continue
        lines.append({'k': kind(ln['cls'], t), 't': t, 'rev': rev})
    lines = apply_2026(no if not sub else -1, title, lines)
    if lines and all('rev' not in l for l in lines[-1:]):
        lines[-1]['rev'] = '2026.5.26' if no in (6, 9, 64) and not sub else ''
    lastrev = ''
    for ln in lines:
        if ln.get('rev') and ln['rev'] > lastrev:
            lastrev = ln['rev']
    data['chapters'][-1]['articles'].append({
        'label': label, 'no': no, 'sub': sub or '', 'title': title,
        'lines': [{'k': l['k'], 't': l['t']} for l in lines],
        'rev': lastrev,
        'hot': bool(no in FREQ and not sub),
        'fresh': bool(lastrev and lastrev >= '2024'),
    })

data['meta'] = {
    'name': '노인장기요양보험법',
    'enforced': '2026. 11. 27.',
    'law': '법률 제21690호(2026. 5. 26. 일부개정)',
    'checked': '2026-12-15',
    'source': '국가법령정보센터 / 국민건강보험공단 법령정보',
}

js = '/* law_data.js — 「노인장기요양보험법」 법률 본문(시행 2026.11.27., 법률 제21690호).\n'
js += '   시행령·시행규칙은 넣지 않았습니다. 원문: 국가법령정보센터. */\n'
js += 'window.YOYANG_LAW = ' + json.dumps(data, ensure_ascii=False, indent=0).replace('\n', '') + ';\n'
open('../law_data.js', 'w', encoding='utf-8').write(js)
n = sum(len(c['articles']) for c in data['chapters'])
print('chapters', len(data['chapters']), 'articles', n, 'bytes', len(js))
for c in data['chapters']:
    print(' ', c['key'], c['title'], len(c['articles']))

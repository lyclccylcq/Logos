#!/usr/bin/env python3
"""Build the private supplement and a public, inspectable source coverage index."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit, urlunsplit, parse_qsl, urlencode
from importlib.machinery import SourceFileLoader

parser = argparse.ArgumentParser()
parser.add_argument('--authorized-private-use', action='store_true', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
cache = root / 'data/imports/interview-2026-12-09/java'
web_cache = root / 'data/library/linked-cache'
base = json.loads((root / 'content/reading-library/catalog.json').read_text())
registry = json.loads((root / 'content/interview-2026-12/source-registry.json').read_text())
converter = SourceFileLoader('html_reading', str(root / 'scripts/html-reading.py')).load_module()
sha = lambda text: hashlib.sha256(text.encode()).hexdigest()
repository = 'CoderLeixiaoshuai/java-eight-part'
current = '77620444e663d2bd54fc2286678162f473478d35'
previous = 'b6fd13203fcd5e07ec0f4d078c453fae74eed1b7'
readme = (cache / 'README.md').read_text()

def canonical(url):
    parts = urlsplit(url)
    return urlunsplit((parts.scheme, parts.netloc, parts.path,
        urlencode([(k,v) for k,v in parse_qsl(parts.query) if k not in {'token','lang','chksm'}]), ''))

def original_link(term):
    return next(canonical(url) for title,url in re.findall(r'\[([^\]\n]+)\]\((https?://[^\s)]+)', readme) if term in title)

plans = [
    dict(id='j-java8-functions', title='详解 Lambda 中 Predicate、Function、Consumer、Supplier 函数式接口', file='docs/java/java8/详解Lambda表达式中Predicate Function Consumer Supplier函数式接口.md', blob='1674edc4b40123b29d160dd68af7210e35b03221', commit=previous, subject='java',stage=5,priority=685, resolution='historical', note='README 仍列出此文，现行提交已删除；从删除前的原仓库提交恢复，不冒充现行文件。'),
    dict(id='j-roadmap',title='Java 学习路线与前置知识（2021 原文）',file='docs/java/roadmap/2021 版最新Java 学习路线图（持续刷新）.md',subject='java',stage=1,priority=-100,resolution='repository-current',note='保留技术路线与知识结构，历史版本和资源推荐不代表现状。'),
    dict(id='j-idea',title='IntelliJ IDEA 开发工具实操',file='docs/tools/推荐十款精选IntelliJIdea插件.md',subject='git',stage=5,priority=10000,resolution='repository-current',note='工具实操作为工程补充，保留原文，不当作核心面试问答。'),
    dict(id='j-resources',title='原作者学习资源导航',file='docs/tools/高效学习资源网站汇总.md',subject='git',stage=5,priority=11000,resolution='repository-current',note='保留参考资源入口；外部整站、付费课程和书籍不冒充已归档正文。'),
    dict(id='j-softbus-history',title='鸿蒙分布式软总线：历史架构案例',file='docs/it-hot/鸿蒙OS尖刀武器之分布式软总线技术.md',subject='distributed',stage=5,priority=10000,resolution='repository-current',note='保留其中的架构技术内容，注明历史产品背景，不作为当前产品规格。'),
    dict(id='x-sharding',title='我们为什么要分库分表？',term='分库分表', mirror='https://developer.aliyun.com/article/940160',cache='aliyun-940160.html',subject='distributed',stage=5,priority=12000),
    dict(id='x-service-mesh',title='ServiceMesh 的前世今生',term='ServiceMesh',mirror='https://developer.aliyun.com/article/940204',cache='aliyun-940204.html',subject='distributed',stage=5,priority=13000),
    dict(id='x-containers',title='Docker 不香吗？为什么还要用 k8s',term='Docker不香',mirror='https://developer.aliyun.com/article/940221',cache='6e3a0a00919349a7ed2d6f4d09d412f337cb117a0e3a0be839f4220d50efed6f.html',subject='distributed',stage=5,priority=14000),
    dict(id='x-observer',title='观察者模式和发布订阅模式的区别',term='观察者和发布',mirror='https://developer.aliyun.com/article/940140',cache='aliyun-940140.html',subject='java',stage=2,priority=10000),
    dict(id='x-git-workflows',title='代码提交与 Git 工作流',term='代码提交能',mirror='https://m.sohu.com/a/448937371_298038',cache='ef3a0c7f470ee4b9cd8f41634666b96341b502e1b9a3938c5a728bdfbf882a64.html',platform='sohu',subject='git',stage=3,priority=10000),
    dict(id='x-pull-request',title='Pull Request 与 Merge Request',term='Pull Request',subject='git',stage=3,priority=11000),
    dict(id='x-code-smells',title='代码坏味道与重构',term='代码坏味道',mirror='https://developer.aliyun.com/article/940136',cache='aliyun-940136.html',subject='java',stage=5,priority=12000),
]
sources, sections, documents, reports = [], [], [], []
for plan in plans:
    source = dict(id=plan['id'],title=plan['title'],kind='java',repository=repository,commit=plan.get('commit',current),
        subjectId=plan['subject'],rights='用户已确认个人非商业全文使用授权；仅保存在私有后端。',
        sectionIds=[],retainedRanges=[],excludedRanges=[],note=plan.get('note',''),resolution=plan.get('resolution','pending'))
    raw = None
    if 'file' in plan:
        raw = (cache / plan['file']).read_text()
        registered = next((item for item in registry['documents'] if item.get('path')==plan['file']),None)
        blob = plan.get('blob') or registered['blob']
        assert hashlib.sha1(('blob '+str(len(raw.encode()))+'\0').encode()+raw.encode()).hexdigest()==blob
        source.update(path=plan['file'],url=f"https://github.com/{repository}/blob/{source['commit']}/{plan['file']}",gitBlob=blob,sha256=sha(raw))
    else:
        source.update(url=plan.get('mirror') or original_link(plan['term']),originalUrl=original_link(plan['term']) if plan.get('term') else plan['mirror'],commit='',path='')
        if plan.get('cache') and (web_cache / plan['cache']).exists():
            html = (web_cache / plan['cache']).read_text()
            try:
                raw = converter.article_markdown(html,plan.get('platform','aliyun'),source['url'])
                source.update(resolution='mirror',htmlSha256=sha(html),sha256=sha(raw),note='仓库外链原站返回验证页；从注明原作者的公开备份恢复，此备份版本可单独核对。')
                if '【原文配图待恢复' in raw:
                    source['unavailableFigures']=raw.count('【原文配图待恢复')
                    source['note']+='其中 '+str(source['unavailableFigures'])+' 张图片仅有原站动态占位信息，正文中明确标记待恢复，未伪造图片链接。'
            except ValueError:
                source.update(note='原站及已找到的公开备份要求人工验证；当前未取得可核对正文，不计为全文已导入。')
        else:
            source.update(note='原文要求验证，现有备份无法取得可核对正文；保留入口及缺口，不用自编文字冒充原文。')
    if raw is not None:
        lines = raw.splitlines(keepends=True)
        start, end = 0,len(lines)
        if 'file' in plan:
            toc=[i for i,line in enumerate(lines) if re.search(r'<!--\s*/(?:Markdown)?TOC\s*-->',line)]
            if toc:start=toc[-1]+1
            elif lines and re.match(r'^>\s*本文首发',lines[0]):start=1
            ads=[i for i,line in enumerate(lines) if re.match(r'^#{1,3}\s*公众号\s*$',line.strip())]
            if ads:end=ads[0]
        body=''.join(lines[start:end])
        if start:source['excludedRanges'].append(dict(start=1,end=start,reason='源站宣传及重复目录'))
        if end<len(lines):source['excludedRanges'].append(dict(start=end+1,end=len(lines),reason='公众号推广'))
        heads=[];fence=None
        for index in range(start,end):
            boundary=re.match(r'^\s*(`{3,}|~{3,})',lines[index])
            if boundary:
                marker=boundary[1][0];fence=None if fence==marker else marker if fence is None else fence
                continue
            match=None if fence else re.match(r'^(#{1,3})\s+(.+?)\s*#*\s*$',lines[index])
            if match:heads.append((index,len(match[1]),match[2]))
        if heads:
            level=min(h[1] for h in heads);heads=[h for h in heads if h[1]==level]
        else:heads=[(start,1,source['title'])]
        parts=[]
        for index,(line,level,title) in enumerate(heads):
            begin=start if index==0 else line;finish=heads[index+1][0] if index+1<len(heads) else end
            markdown=''.join(lines[begin:finish]);identifier='read-'+source['id']+'-'+str(line+1).zfill(4)
            meta=dict(id=identifier,sourceId=source['id'],title=re.sub(r'[*`]', '',title),originalHeading=title,
                subjectId=plan['subject'],stage=plan['stage'],sequence=index+1,learningPriority=plan['priority']+index/100,
                topicId='linked-topic-'+source['id'],topicTitle=source['title'],startLine=begin+1,endLine=finish,headingLine=line+1,
                characters=len(markdown),codeBlocks=len(re.findall(r'^\s*```',markdown,re.M))//2,sha256=sha(markdown),notes=[])
            if source['note']:meta['notes'].append(dict(kind='来源与版本',text=source['note']))
            if float(meta['learningPriority']).is_integer():meta['learningPriority']=int(meta['learningPriority'])
            if source['id']=='x-containers':meta['notes'].append(dict(kind='历史版本边界',text='本文保留历史原貌。Docker 与 Kubernetes 并非同层替代；当前 Kubernetes 经 CRI 接入容器运行时。文中 Swarm 淘汰和市场现状说法不作为已核实现状。',sources=[dict(title='Kubernetes 容器运行时',url='https://kubernetes.io/docs/setup/production-environment/container-runtimes/')]))
            sections.append(meta);parts.append(dict(id=identifier,markdown=markdown));source['sectionIds'].append(identifier)
        source.update(bodySha256=sha(body),retainedCharacters=len(body),retainedRanges=[dict(start=start+1,end=end)],lineCount=len(lines))
        assert ''.join(p['markdown'] for p in parts)==body
        documents.append(dict(id=source['id'],rawSha256=source['sha256'],bodySha256=source['bodySha256'],markdown=body,sections=parts))
    else:
        source.update(retainedCharacters=0,bodySha256='',sha256='',lineCount=0)
    sources.append(source)
    reports.append(dict(id=source['id'],title=source['title'],resolution=source['resolution'],availableInBundle=raw is not None))

series=[dict(id='java8',title='Java 8 实战',description='按原作者系列逐篇阅读，补回被删除的函数式接口原文；五篇原文均可分别进入全文阅读。',
    sourceIds=['j-lambda','j-functional','j-stream','j-java8-functions','j-optional']),
    dict(id='java-concurrency',title='Java 并发编程',description='线程 → 内存模型 → CAS 与原子类 → 锁 → 协作与隔离',sourceIds=['j-threads','j-jmm','j-cas','j-atomic','j-locks','j-latch','j-threadlocal']),
    dict(id='architecture',title='架构与工程补充',description='原仓库中的技术外链、工程实践与完整学习路线。',sourceIds=[p['id'] for p in plans if p['id']!='j-java8-functions'])]
supplement=dict(id='logos-linked-readings',version='2026-12-09.1',sources=sources,sections=sections,topics=[dict(id='linked-topic-'+s['id'],title=s['title'],subjectId=s['subjectId']) for s in sources if s['sectionIds']],series=series)
coverage=[]
existing={s['path']:s for s in base['sources'] if s['kind']=='java'}
extra={s.get('path'):s for s in sources if s.get('path')}
for number,line in enumerate(readme.splitlines(),1):
    for title,url in re.findall(r'(?<!!)\[([^\]\n]+)\]\(([^\s)]+)',line):
        if url.startswith('#') or url.endswith(('/pulls','/issues')):continue
        target=unquote(url).lstrip('/')
        source=existing.get(target) or extra.get(target)
        if not source and 'annotation/' in target:source=next(s for s in base['sources'] if s['id']=='j-annotation')
        if not source and url.startswith('http'):
            source=next((s for s in sources if canonical(url)==s.get('originalUrl')),None)
        coverage.append(dict(title=title,url=f'https://github.com/{repository}/blob/{current}/README.md#L{number}',targetUrl=url if url.startswith('http') else f'https://github.com/{repository}/blob/{current}/{target}',originalHref=url,line=number,repository=repository,
            sourceId=source['id'] if source else None,status=source.get('resolution','repository-current') if source else 'excluded',
            reason=source.get('note','完整技术正文已保留') if source else '职业经历、招聘分享、推广、资源包广告或非技术内容；不作为技术教材。'))
supplement['coverage']=coverage
covered={entry['sourceId'] for entry in coverage if entry['sourceId']}
for source in base['sources']:
    if source['id'] not in covered:
        coverage.append(dict(title=source['title'],url=source['url'],line=None,repository=source['repository'],sourceId=source['id'],status='repository-current',reason='仓库技术正文，按文件目录逐篇核对。'))
ai_readme=(root/'data/imports/interview-2026-12-09/ai/README.md').read_text()
for title,url in re.findall(r'(?<!!)\[([^\]\n]+)\]\((https?://[^\s)]+)',ai_readme):
    if any(host in url for host in ['arxiv.org','github.com/llmgenai','github.com/KalyanKS-NLP']):
        coverage.append(dict(title=title,url=url,line=None,repository='Lau-Jonathan/LLM-Agent-Interview-Guide',sourceId=None,status='reference',reason='原仓库列出的论文或相关资料库参考，保留链接，不把整个外部站点冒充已归档正文。'))
out=root/'content/reading-library/linked-catalog.json';out.write_text(json.dumps(supplement,ensure_ascii=False,indent=2)+'\n')
# JS hashes JSON.stringify rather than the pretty-printed bytes.
catalog_digest=sha(json.dumps(supplement,ensure_ascii=False,separators=(',',':')))
asset_cache=root/'data/library/linked-image-assets.json'
bundle=dict(id=supplement['id'],version=supplement['version'],catalogSha256=catalog_digest,documents=documents,assets=json.loads(asset_cache.read_text()) if asset_cache.exists() else [])
bundle_path=root/'data/library/linked-readings.json';bundle_path.write_text(json.dumps(bundle,ensure_ascii=False,separators=(',',':')));bundle_path.chmod(0o600)
(web_cache/'recovery-report.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(dict(sources=len(sources),completeDocuments=len(documents),sections=len(sections),characters=sum(s['retainedCharacters'] for s in sources),pending=[s['id'] for s in sources if not s['sectionIds']],indexEntries=len(coverage)),ensure_ascii=False))

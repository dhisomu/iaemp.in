"""Builds search-index.json from the pages. Run after changing content:  python tools/build_search.py

Uses the Python standard library only. Email addresses and phone numbers are left out of the index.
"""
import json
import pathlib
import re
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
SKIP = {'header', 'nav', 'footer', 'script', 'style', 'form', 'dialog', 'select', 'button'}


class Node:
    def __init__(self, tag, attrs=None):
        self.tag, self.attrs, self.children = tag, dict(attrs or {}), []

    def has(self, name):
        return name in (self.attrs.get('class') or '').split()

    def walk(self):
        yield self
        for child in self.children:
            if isinstance(child, Node):
                yield from child.walk()

    def find(self, test):
        return next((n for n in self.walk() if test(n)), None)

    def text(self, skip=lambda n: False):
        parts = []
        for child in self.children:
            if isinstance(child, str):
                parts.append(child)
            elif child.tag not in SKIP and not skip(child):
                parts.append(' ' + child.text(skip) + ' ')
        return ' '.join(''.join(parts).split())


class Tree(HTMLParser):
    def __init__(self):
        super().__init__()
        self.root = Node('root')
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def clean(text):
    text = re.sub(r'[\w.+-]+@[\w-]+(\.[\w-]+)+', ' ', text)
    text = re.sub(r'(?<!\w)\+?\d[\d\s-]{8,}\d', ' ', text)
    return ' '.join(text.split())


def heading(node):
    found = node.find(lambda n: n.tag in ('h1', 'h2', 'h3'))
    return found.text() if found else ''


# Cards that get their own entries, so they are left out of the page text
def is_card(node):
    return node.has('video-card') or node.has('uw-card') or node.has('president-card') or node.has('post-card')


entries, seen = [], set()


def add(kind, title, url, text):
    title, text = clean(title), clean(text)
    if title and (kind, url, title) not in seen:
        seen.add((kind, url, title))
        entries.append({'k': kind, 't': title, 'u': url, 'x': text})


for path in sorted(ROOT.glob('*.html')):
    tree = Tree()
    tree.feed(path.read_text(encoding='utf-8'))
    body = tree.root.find(lambda n: n.tag == 'body')
    page = tree.root.find(lambda n: n.tag == 'title').text().split('|')[0].strip()
    name = path.name
    if name == 'index.html':
        page = 'Home'
    kind = 'Blog' if name.startswith('blog-') else 'Pages'

    if name == 'videos.html':
        for card in (n for n in body.walk() if n.has('video-card')):
            video = card.find(lambda n: 'data-video' in n.attrs).attrs['data-video']
            add('Videos', heading(card), f'videos.html?find={video}',
                card.find(lambda n: n.has('video-note')).text())
    if name == 'urja-watch.html':
        for card in (n for n in body.walk() if n.has('uw-card')):
            pdf = card.find(lambda n: n.tag == 'a').attrs['href']
            add('Urja Watch', heading(card), f'urja-watch.html?find={pdf}',
                card.text(skip=lambda n: n.has('uw-actions')))
    if name == 'central-council.html':
        for card in (n for n in body.walk() if n.has('president-info')):
            member = heading(card)
            add('Pages', f'{member} (Central Council)', f'central-council.html?find={member}',
                card.text(skip=lambda n: n.has('member-contact')))

    if kind == 'Blog':
        add('Blog', page, name, body.text(skip=is_card))
        continue
    skip = lambda n: is_card(n) or n.has('video-grid') or n.has('member-contact') or n.has('president-info')
    sections = [n for n in body.walk() if n.tag == 'section']
    for section in sections:
        title = heading(section)
        url = name + ('#' + section.attrs['id'] if section.attrs.get('id') else '')
        text = section.text(skip=skip)
        if len(text) > 40:
            add('Pages', f'{page}: {title}' if title and title != page else page, url, text)
    rest = body.text(skip=lambda n: skip(n) or n.tag == 'section')
    if len(rest) > 100:
        add('Pages', page, name, rest)

(ROOT / 'search-index.json').write_text(json.dumps(entries, ensure_ascii=False, separators=(',', ':')) + '\n',
                                        encoding='utf-8', newline='\n')
kinds = {}
for entry in entries:
    kinds[entry['k']] = kinds.get(entry['k'], 0) + 1
print(len(entries), 'entries', kinds)

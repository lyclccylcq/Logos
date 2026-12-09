"""Convert a selected article DOM, preserving prose, code, tables and figures.

This module does not fetch pages or execute scripts. Site chrome is excluded by
selecting the article container before conversion. Challenge pages are rejected.
"""
from html.parser import HTMLParser
from urllib.parse import urljoin, unquote
import json
import re
import ast


class Element:
    def __init__(self, tag="root", attrs=None):
        self.tag, self.attrs, self.children = tag, dict(attrs or []), []

    def find(self, predicate):
        if predicate(self):
            return self
        for child in self.children:
            if isinstance(child, Element):
                result = child.find(predicate)
                if result is not None:
                    return result
        return None


class Document(HTMLParser):
    void = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.root = Element()
        self.stack = [self.root]
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        node = Element(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in self.void:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in self.void:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                self.stack = self.stack[:index]
                break

    def handle_data(self, text):
        self.stack[-1].children.append(text)


def plain(node):
    return node if isinstance(node, str) else "".join(plain(child) for child in node.children)


def markdown(node, base="", depth=0):
    if isinstance(node, str):
        return re.sub(r"\s+", " ", node)
    tag, attrs = node.tag, node.attrs
    if tag in {"script", "style", "noscript", "iframe", "button"}:
        return ""
    if tag == "pre":
        value = plain(node).strip("\n")
        fence = "`" * max(3, max([len(run) + 1 for run in re.findall(r"`+", value)] or [3]))
        return "\n\n" + fence + "\n" + value + "\n" + fence + "\n\n"
    if tag == "card":
        name = attrs.get("name")
        try:
            value = json.loads(unquote(attrs.get("value", "").removeprefix("data:")))
        except (ValueError, TypeError):
            value = {}
        if name == "image":
            return "\n\n![" + value.get("alt", "原文配图") + "](<" + urljoin(base, value["src"]) + ">)\n\n"
        if name in {"codeblock", "code"}:
            code = value.get("code", value.get("value", ""))
            return "\n\n```" + value.get("mode", "") + "\n" + code + "\n```\n\n"
        if name == "hr":
            return "\n\n---\n\n"
        if name:
            raise ValueError("Unsupported article card: " + name)
    if tag == "img":
        src = attrs.get("data-src") or attrs.get("src", "")
        if "content-image" in attrs.get("class", "").split() and not re.match(r"^(?:https?:)?//|/", src):
            return "\n\n> 【原文配图待恢复：原站使用动态图片地址】\n\n"
        return "![" + attrs.get("alt", "原文配图").replace("]", "") + "](<" + urljoin(base, src) + ">)" if src else ""
    if tag == "table":
        rows = []
        def collect(current):
            if not isinstance(current, Element):
                return
            if current.tag == "tr":
                rows.append([markdown(cell, base).strip().replace("|", "\\|").replace("\n", "<br>") for cell in current.children if isinstance(cell, Element) and cell.tag in {"th", "td"}])
            else:
                for child in current.children:
                    collect(child)
        collect(node)
        if not rows:
            return ""
        width = max(map(len, rows))
        lines = ["| " + " | ".join(row + [""] * (width - len(row))) + " |" for row in rows]
        lines.insert(1, "| " + " | ".join(["---"] * width) + " |")
        return "\n\n" + "\n".join(lines) + "\n\n"
    if tag in {"ul", "ol"}:
        entries = []
        for index, child in enumerate(c for c in node.children if isinstance(c, Element) and c.tag == "li"):
            value = "".join(markdown(c, base, depth + 1) for c in child.children).strip()
            marker = str(index + 1) + ". " if tag == "ol" else "- "
            entries.append("  " * depth + marker + value.replace("\n", "\n  "))
        return "\n\n" + "\n".join(entries) + "\n\n"
    body = "".join(markdown(child, base, depth) for child in node.children)
    if re.fullmatch(r"h[1-6]", tag):
        return "\n\n" + "#" * int(tag[1]) + " " + body.strip() + "\n\n"
    if tag in {"p", "div", "section", "article"}:
        return "\n\n" + body.strip() + "\n\n"
    if tag == "br":
        return "\n"
    if tag == "hr":
        return "\n\n---\n\n"
    if tag in {"strong", "b"}:
        return "**" + body.strip() + "**" if body.strip() else ""
    if tag in {"em", "i"}:
        return "*" + body.strip() + "*" if body.strip() else ""
    if tag == "code":
        return "`" + body.strip() + "`"
    if tag == "a" and attrs.get("href"):
        return "[" + body.strip() + "](" + urljoin(base, attrs["href"]) + ")"
    if tag == "blockquote":
        return "\n\n" + "\n".join("> " + line for line in body.strip().splitlines()) + "\n\n"
    return body


def article_markdown(html, platform, base):
    if platform == "aliyun":
        match = re.search(r"GLOBAL_CONFIG\.larkContent\s*=\s*'((?:\\.|[^'\\])*)'", html)
        if not match:
            raise ValueError("Missing published article data")
        # Decode a string literal, never evaluate website JavaScript.
        value = ast.literal_eval("'" + match[1] + "'")
        value = re.sub(r"\\u([a-fA-F0-9]{4})", lambda m: chr(int(m[1], 16)), value).replace("\\/", "/").replace('\\"', '"')
        root = Document(value).root
    elif platform == "sohu":
        root = Document(html).root.find(lambda n: "article-main" in n.attrs.get("class", "").split())
    else:
        raise ValueError("Unsupported platform")
    if root is None:
        raise ValueError("Article container not found")
    result = re.sub(r"\n{3,}", "\n\n", markdown(root, base)).strip() + "\n"
    if len(result) < 500:
        raise ValueError("Empty or challenged article")
    return result

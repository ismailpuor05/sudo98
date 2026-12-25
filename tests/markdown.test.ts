import test from 'node:test';
import assert from 'node:assert/strict';
import { renderProjectDescription } from '../src/lib/markdown.ts';

test('renders supported Markdown with demoted headings, safe links and plain text', () => {
  const result = renderProjectDescription(`
# عنوان اصلی

متن **مهم** با [مستندات](https://example.com/docs) و \`npm test\`.

## فهرست

- یک
- دو

> نکته

\`\`\`bash
npm install example
\`\`\`
`);

  assert.ok(result);
  assert.equal(result.html.includes('<h1'), false);
  assert.equal(result.html.includes('<h2'), false);
  assert.equal(result.html.includes('<h3>عنوان اصلی</h3>'), true);
  assert.equal(result.html.includes('<h3>فهرست</h3>'), true);
  assert.equal(result.html.includes('<strong>مهم</strong>'), true);
  assert.equal(
    result.html.includes(
      '<a href="https://example.com/docs" target="_blank" rel="noopener noreferrer nofollow ugc">مستندات</a>',
    ),
    true,
  );
  assert.equal(result.html.includes('<ul>'), true);
  assert.equal(result.html.includes('<blockquote>'), true);
  assert.equal(result.html.includes('<pre><code>npm install example'), true);

  assert.equal(result.text.includes('عنوان اصلی'), true);
  assert.equal(result.text.includes('مستندات'), true);
  assert.equal(result.text.includes('npm install example'), true);
  assert.equal(result.text.includes('**'), false);
});

test('drops raw HTML and scripts instead of rendering them', () => {
  const result = renderProjectDescription(`
# امن

<script>alert('xss')</script>

<iframe src="https://evil.example"></iframe>

سلام <img src=x onerror=alert(1)> <b>پررنگ</b> و <span onclick="alert(1)">متن</span>.

[بد](javascript:alert(1)) [خوب](https://example.com)
`);

  assert.ok(result);
  assert.equal(result.html.includes('<script'), false);
  assert.equal(result.html.includes('alert(\'xss\')'), false);
  assert.equal(result.html.includes('<iframe'), false);
  assert.equal(result.html.includes('<img'), false);
  assert.equal(result.html.includes('onerror'), false);
  assert.equal(result.html.includes('onclick'), false);
  assert.equal(result.html.includes('<b>'), false);
  assert.equal(result.html.includes('href="javascript:'), false);
  assert.equal(result.html.includes('href="https://example.com"'), true);
  assert.equal(result.html.includes('سلام'), true);
  assert.equal(result.text.includes('alert(\'xss\')'), false);
});

test('rejects relative, protocol-relative and non-allowlisted link schemes', () => {
  const result = renderProjectDescription(`
[نسبی](/p/hazm)
[بدون پروتکل](//example.com)
[داده](data:text/html,<script>alert(1)</script>)
[تلگرام](tg://resolve?domain=example)
[ایمیل](mailto:test@example.com)
`);

  assert.ok(result);
  assert.equal(result.html.includes('href="/p/hazm"'), false);
  assert.equal(result.html.includes('href="//example.com"'), false);
  assert.equal(result.html.includes('href="data:'), false);
  assert.equal(result.html.includes('href="tg:'), false);
  assert.equal(result.html.includes('href="mailto:test@example.com"'), true);
});

test('drops Markdown images and does not add their alt text to search text', () => {
  const result = renderProjectDescription(
    'متن امن\n\n![tracker](https://evil.example/pixel.png)',
  );

  assert.ok(result);
  assert.equal(result.html.includes('<img'), false);
  assert.equal(result.html.includes('tracker'), false);
  assert.equal(result.text.includes('tracker'), false);
  assert.equal(result.text, 'متن امن');
});

test('empty or HTML-only descriptions return null', () => {
  assert.equal(renderProjectDescription(undefined), null);
  assert.equal(renderProjectDescription('   \n'), null);
  assert.equal(renderProjectDescription('<script>alert(1)</script>'), null);
  assert.equal(renderProjectDescription('<!-- فقط کامنت -->'), null);
});

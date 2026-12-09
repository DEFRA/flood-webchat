import { containsHtml } from '../../../src/client/lib/contains-html.js'

describe('containsHtml', () => {
  it.each([
    '<img src="invalid" onerror="alert(\'XSS-05\')">',
    '<ScRiPt>alert(1)</ScRiPt>',
    '<style>* { color: red !important; }</style>',
    '<svg onload="alert(1)"></svg>',
    '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
    '<div style="color: red !important;">text</div>',
    '<a href="https://example.com">link</a>',
    '<custom-element>text</custom-element>',
    '<person@example.com>',
    'Contact <first.last+alerts@example.co.uk> or <OTHER@EXAMPLE.COM>.',
    '<person@example.com><img src="invalid" onerror="alert(1)">',
    '<person@example.com onmouseover="alert(1)">',
    '<img/src=person@example.com>',
    '<person@example.com><style>body { display: none; }</style>'
  ])('returns true when text contains HTML content: %s', text => {
    expect(containsHtml(text)).toBe(true)
  })

  it.each([
    'Water is 2 < 5 metres & rising > 1 metre',
    'Contact O\'Brien at https://example.com/?a=1&b=2',
    'Use < and > for comparisons',
    'Contact person@example.com.',
    '&lt;script&gt;literal text&lt;/script&gt;',
    ''
  ])('returns false when text is ordinary text: %s', text => {
    expect(containsHtml(text)).toBe(false)
  })
})

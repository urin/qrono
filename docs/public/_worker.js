const markdownRoutes = new Map([
  ['/', '/index.md'],
  ['/index.html', '/index.md'],
  ['/introduction', '/introduction.md'],
  ['/introduction.html', '/introduction.md'],
  ['/comparison', '/comparison.md'],
  ['/comparison.html', '/comparison.md'],
  ['/api/', '/api.md'],
  ['/api/index.html', '/api.md'],
  ['/projects', '/projects.md'],
  ['/projects.html', '/projects.md'],
])

const contentTypes = new Map([
  ['/.well-known/api-catalog', 'application/linkset+json; charset=utf-8'],
  ['/.well-known/agent-skills/index.json', 'application/json; charset=utf-8'],
  ['/.well-known/agent-skills/qrono/SKILL.md', 'text/markdown; charset=utf-8'],
  ['/AGENTS.md', 'text/markdown; charset=utf-8'],
  ['/auth.md', 'text/markdown; charset=utf-8'],
])

const discoveryLinks = [
  '</sitemap.xml>; rel="sitemap"; type="application/xml"; title="Sitemap"',
  '</llms.txt>; rel="alternate"; type="text/plain"; title="llms.txt"',
  '</llms-full.txt>; rel="alternate"; type="text/plain"; title="llms-full.txt"',
  '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"; title="API catalog"',
  '</.well-known/agent-skills/index.json>; rel="agent-skills"; type="application/json"; title="Agent skills"',
  '</AGENTS.md>; rel="help"; type="text/markdown"; title="Agent instructions"',
]

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const accept = request.headers.get('accept') ?? ''
    const markdownPath = markdownRoutes.get(url.pathname)
    const headers = new Headers()

    if (markdownPath && accept.includes('text/markdown')) {
      const markdownUrl = new URL(markdownPath, url)
      const response = await env.ASSETS.fetch(new Request(markdownUrl, request))
      headers.set('Content-Type', 'text/markdown; charset=utf-8')
      headers.set('Link', discoveryLinks.join(', '))
      headers.set('Access-Control-Allow-Origin', '*')
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      })
    }

    const response = await env.ASSETS.fetch(request)
    const responseHeaders = new Headers(response.headers)

    if (accept.includes('text/html')) {
      responseHeaders.set('Link', discoveryLinks.join(', '))
    }

    const contentType = contentTypes.get(url.pathname)
    if (contentType) {
      responseHeaders.set('Content-Type', contentType)
    }

    responseHeaders.set('Access-Control-Allow-Origin', '*')

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    })
  },
}

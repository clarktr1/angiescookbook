import * as contenful from 'contentful'

const client = contenful.createClient({
  space: import.meta.env.VITE_CONTENTFUL_SPACE_ID,
  accessToken: import.meta.env.VITE_CONTENTFUL_ACCESS_TOKEN,
  environment: import.meta.env.VITE_CONTENTFUL_ENVIRONMENT,
})

export { client }

// Resize and re-encode a Contentful asset via its Images API.
export function ctfImage(url, width) {
  return url ? `${url}?w=${width}&fm=webp&q=75` : ''
}

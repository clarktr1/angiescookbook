// Admin API for creating and deleting recipes. Runs on Netlify, so the
// Contentful management token never reaches the browser.
//
// Env vars (Netlify site settings, or .env for `netlify dev`):
//   ADMIN_PASSWORD               password the /admin page sends
//   CONTENTFUL_MANAGEMENT_TOKEN  Contentful personal access token (write access)
//   VITE_CONTENTFUL_SPACE_ID     already set for the site build
//   VITE_CONTENTFUL_ENVIRONMENT  already set for the site build
import { createHash, timingSafeEqual } from 'node:crypto'
import { createClient } from 'contentful-management'

const LOCALE = 'en-US'

const json = (status, body) => Response.json(body, { status })

function isAuthorized(req) {
  const given = (req.headers.get('authorization') || '').replace(/^Bearer /, '')
  const hash = (s) => createHash('sha256').update(s).digest()
  return timingSafeEqual(hash(given), hash(process.env.ADMIN_PASSWORD))
}

function managementClient() {
  return createClient(
    { accessToken: process.env.CONTENTFUL_MANAGEMENT_TOKEN },
    {
      type: 'plain',
      defaults: {
        spaceId: process.env.VITE_CONTENTFUL_SPACE_ID,
        environmentId: process.env.VITE_CONTENTFUL_ENVIRONMENT || 'master',
      },
    },
  )
}

const slugify = (text) =>
  text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

async function uniqueSlug(client, title) {
  const base = slugify(title) || 'recipe'
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    const { total } = await client.entry.getMany({
      query: { content_type: 'recipe', 'fields.recipeSlug': slug, limit: 0 },
    })
    if (total === 0) return slug
  }
}

const cleanList = (value) =>
  Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : []

// Blank-line-separated text -> Contentful rich text paragraphs.
function toRichText(text) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  return {
    nodeType: 'document',
    data: {},
    content: paragraphs.map((value) => ({
      nodeType: 'paragraph',
      data: {},
      content: [{ nodeType: 'text', value, marks: [], data: {} }],
    })),
  }
}

async function createRecipe(client, body) {
  const title = String(body.title || '').trim()
  const time = String(body.time || '').trim()
  const category = String(body.category || '').trim()
  const description = String(body.description || '').trim()
  const tags = cleanList(body.tags)
  const ingredients = cleanList(body.ingredients)
  const instructions = cleanList(body.instructions)
  const image = body.image

  const missing = [
    !title && 'title',
    !time && 'time',
    !tags.length && 'tags',
    !ingredients.length && 'ingredients',
    !instructions.length && 'instructions',
  ].filter(Boolean)
  if (missing.length) return json(400, { error: `Missing: ${missing.join(', ')}` })
  if (image && !String(image.contentType || '').startsWith('image/')) {
    return json(400, { error: 'The photo must be an image file.' })
  }

  const slug = await uniqueSlug(client, title)
  const fields = {
    recipeTitle: title,
    recipeSlug: slug,
    recipeTags: tags,
    recipeTime: time,
    recipeIngredients: ingredients,
    recipeInstructions: instructions,
  }
  if (category) fields.recipeCategory = category
  if (description) fields.recipeDescription = toRichText(description)

  if (image) {
    const asset = await client.asset.createFromFiles({}, {
      fields: {
        title: { [LOCALE]: title },
        file: {
          [LOCALE]: {
            contentType: image.contentType,
            fileName: image.fileName,
            file: Buffer.from(image.data, 'base64'),
          },
        },
      },
    })
    const processed = await client.asset.processForAllLocales({}, asset)
    await client.asset.publish({ assetId: processed.sys.id }, processed)
    fields.recipeImage = { sys: { type: 'Link', linkType: 'Asset', id: processed.sys.id } }
  }

  const localized = Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, { [LOCALE]: value }]),
  )
  const entry = await client.entry.create({ contentTypeId: 'recipe' }, { fields: localized })
  await client.entry.publish({ entryId: entry.sys.id }, entry)

  return json(201, { id: entry.sys.id, title, slug, category })
}

// Deletes the recipe entry only; its photo stays in the media library.
async function deleteRecipe(client, id) {
  if (!id) return json(400, { error: 'Missing recipe id.' })
  const entry = await client.entry.get({ entryId: id })
  if (entry.sys.contentType.sys.id !== 'recipe') {
    return json(400, { error: 'That entry is not a recipe.' })
  }
  if (entry.sys.publishedVersion) await client.entry.unpublish({ entryId: id })
  await client.entry.delete({ entryId: id })
  return json(200, { ok: true })
}

// contentful-management puts a JSON summary of the API error in err.message.
function contentfulError(err) {
  try {
    return JSON.parse(err.message).message
  } catch {
    return 'Contentful request failed.'
  }
}

export default async (req) => {
  if (!process.env.ADMIN_PASSWORD || !process.env.CONTENTFUL_MANAGEMENT_TOKEN) {
    return json(500, { error: 'Admin is not configured on the server.' })
  }
  if (!isAuthorized(req)) return json(401, { error: 'Wrong password.' })

  try {
    switch (req.method) {
      case 'GET':
        return json(200, { ok: true }) // password check
      case 'POST':
        return await createRecipe(managementClient(), await req.json())
      case 'DELETE':
        return await deleteRecipe(managementClient(), new URL(req.url).searchParams.get('id'))
      default:
        return json(405, { error: 'Method not allowed.' })
    }
  } catch (err) {
    console.error(err)
    return json(502, { error: contentfulError(err) })
  }
}

// Admin API for creating, editing and deleting recipes. Runs on Netlify, so the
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

// Contentful rich text -> blank-line-separated text, one block per paragraph.
function fromRichText(doc) {
  const text = (node) => node.value ?? (node.content || []).map(text).join('')
  return (doc?.content || []).map(text).map((p) => p.trim()).filter(Boolean).join('\n\n')
}

// Validates a create/update request body.
function readRecipe(body) {
  const recipe = {
    title: String(body.title || '').trim(),
    time: String(body.time || '').trim(),
    category: String(body.category || '').trim(),
    description: String(body.description || '').trim(),
    tags: cleanList(body.tags),
    ingredients: cleanList(body.ingredients),
    instructions: cleanList(body.instructions),
    image: body.image,
  }

  const missing = [
    !recipe.title && 'title',
    !recipe.time && 'time',
    !recipe.tags.length && 'tags',
    !recipe.ingredients.length && 'ingredients',
    !recipe.instructions.length && 'instructions',
  ].filter(Boolean)
  if (missing.length) return { error: `Missing: ${missing.join(', ')}` }
  if (recipe.image && !String(recipe.image.contentType || '').startsWith('image/')) {
    return { error: 'The photo must be an image file.' }
  }
  return recipe
}

// Uploads, processes and publishes a photo. Returns its link and URL.
async function uploadImage(client, title, image) {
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
  return {
    link: { sys: { type: 'Link', linkType: 'Asset', id: processed.sys.id } },
    url: processed.fields.file?.[LOCALE]?.url,
  }
}

async function getRecipeEntry(client, id) {
  const entry = await client.entry.get({ entryId: id })
  return entry.sys.contentType.sys.id === 'recipe' ? entry : null
}

async function createRecipe(client, body) {
  const recipe = readRecipe(body)
  if (recipe.error) return json(400, { error: recipe.error })
  const { title, time, category, description, tags, ingredients, instructions, image } = recipe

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
  if (image) fields.recipeImage = (await uploadImage(client, title, image)).link

  const localized = Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, { [LOCALE]: value }]),
  )
  const entry = await client.entry.create({ contentTypeId: 'recipe' }, { fields: localized })
  await client.entry.publish({ entryId: entry.sys.id }, entry)

  return json(201, { id: entry.sys.id, title, slug, category })
}

// Returns one recipe in the shape the admin form uses.
async function readRecipeById(client, id) {
  const entry = await getRecipeEntry(client, id)
  if (!entry) return json(400, { error: 'That entry is not a recipe.' })
  const field = (key) => entry.fields[key]?.[LOCALE]
  const imageId = field('recipeImage')?.sys?.id
  const asset = imageId ? await client.asset.get({ assetId: imageId }) : null
  return json(200, {
    id,
    title: field('recipeTitle') || '',
    slug: field('recipeSlug'),
    category: field('recipeCategory') || '',
    time: field('recipeTime') || '',
    tags: field('recipeTags') || [],
    ingredients: field('recipeIngredients') || [],
    instructions: field('recipeInstructions') || [],
    description: fromRichText(field('recipeDescription')),
    image: asset?.fields.file?.[LOCALE]?.url || null,
  })
}

// Updates a recipe in place. Title, time and slug can't be edited, so the
// stored values are kept whatever the request sends.
async function updateRecipe(client, id, body) {
  if (!id) return json(400, { error: 'Missing recipe id.' })
  const entry = await getRecipeEntry(client, id)
  if (!entry) return json(400, { error: 'That entry is not a recipe.' })
  const recipe = readRecipe({
    ...body,
    title: entry.fields.recipeTitle?.[LOCALE],
    time: entry.fields.recipeTime?.[LOCALE],
  })
  if (recipe.error) return json(400, { error: recipe.error })
  const { title, category, description, tags, ingredients, instructions, image } = recipe

  const set = (key, value) => { entry.fields[key] = { [LOCALE]: value } }
  set('recipeTags', tags)
  set('recipeIngredients', ingredients)
  set('recipeInstructions', instructions)
  if (category) set('recipeCategory', category)
  else delete entry.fields.recipeCategory

  // Only rewrite the description when it changed, so formatting added in
  // Contentful (headings, bold) survives an edit that didn't touch it.
  if (!description) delete entry.fields.recipeDescription
  else if (description !== fromRichText(entry.fields.recipeDescription?.[LOCALE])) {
    set('recipeDescription', toRichText(description))
  }

  let imageUrl = null
  if (image) {
    const uploaded = await uploadImage(client, title, image)
    set('recipeImage', uploaded.link)
    imageUrl = uploaded.url
  }

  const updated = await client.entry.update({ entryId: id }, entry)
  await client.entry.publish({ entryId: id }, updated)

  return json(200, { id, title, slug: entry.fields.recipeSlug?.[LOCALE], category, image: imageUrl })
}

// Deletes the recipe entry only; its photo stays in the media library.
async function deleteRecipe(client, id) {
  if (!id) return json(400, { error: 'Missing recipe id.' })
  const entry = await getRecipeEntry(client, id)
  if (!entry) return json(400, { error: 'That entry is not a recipe.' })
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

  const id = new URL(req.url).searchParams.get('id')
  try {
    switch (req.method) {
      case 'GET':
        if (!id) return json(200, { ok: true }) // password check
        return await readRecipeById(managementClient(), id)
      case 'POST':
        return await createRecipe(managementClient(), await req.json())
      case 'PUT':
        return await updateRecipe(managementClient(), id, await req.json())
      case 'DELETE':
        return await deleteRecipe(managementClient(), id)
      default:
        return json(405, { error: 'Method not allowed.' })
    }
  } catch (err) {
    console.error(err)
    return json(502, { error: contentfulError(err) })
  }
}

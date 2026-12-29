export function metalFilter(metal: string, category: string) {
  if (metal !== 'Silver' || ['Payal','Jodve','Baby jewellery','Pooja articles'].includes(category)) return category
  return 'Silver ' + category.toLowerCase()
}

export function validatePhoto(file: File) {
  if (!['image/jpeg','image/png','image/webp','image/avif','image/heic','image/heif'].includes(file.type)
      || !file.size || file.size > 20 * 1024 * 1024) {
    throw Error('Choose a photo up to 20 MB. JPG, PNG and WebP work on most phones.')
  }
}

// Re-encode the decoded pixels so GPS and other camera metadata stay off the website.
export async function preparePhoto(file: File) {
  validatePhoto(file)
  const image = await createImageBitmap(file, {imageOrientation:'from-image'}).catch(() => {
    throw Error('This browser cannot open the photo. Try a JPG or PNG.')
  })
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 2048 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Could not prepare the photo. Try a smaller image.')
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const result = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', .91))
    if (!result || result.type !== 'image/webp' || result.size > 5242880)
      throw Error('Could not make a WebP under 5 MB. Try a smaller photo or a different browser.')
    return result
  } finally {
    image.close()
  }
}

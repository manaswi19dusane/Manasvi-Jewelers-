export type Mark = { x: number, y: number, note: string }
export type Reference = { src: string, label: string, marks: Mark[] }

async function decodePhoto(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
}

export async function prepareReferences(files: File[], count: number, decode = decodePhoto) {
  if (count + files.length > 6) throw new Error('Choose up to six references in total.')
  if (files.some(f => !['image/jpeg','image/png','image/webp'].includes(f.type) || f.size > 10 * 1024 * 1024))
    throw new Error('Choose JPG, PNG or WebP files up to 10 MB each.')

  const additions: Reference[] = []
  try {
    for (const file of files) {
      const src = URL.createObjectURL(file)
      additions.push({ src, label: file.name, marks: [] })
      await decode(src)
    }
    return additions
  } catch {
    additions.forEach(photo => URL.revokeObjectURL(photo.src))
    throw new Error('A photo could not be read. Try another file.')
  }
}

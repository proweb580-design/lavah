"use server"

import { randomUUID } from "node:crypto"
import { put } from "@vercel/blob"
import { updateTag } from "next/cache"
import { z } from "zod"

import { categorySchema, optionSchema, productSchema, toTiyin } from "@/lib/validators/admin"
import { Prisma } from "@/generated/prisma/client"
import { adminAction, requireAdmin } from "@/server/admin"
import { db } from "@/server/db"
import { CATALOG_TAG } from "@/server/services/catalog"

const INVALID = "Проверьте поля формы"
const SLUG_TAKEN = "Такой адрес (slug) уже занят"
const id = z.string().min(1).max(40)
const bool = z.boolean()

const isUnique = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002"

export async function saveProductAction(productId: unknown, input: unknown) {
  return adminAction(async () => {
    const parsed = productSchema.safeParse(input)
    if (!parsed.success) return INVALID
    const { sizes, optionGroupIds, ...fields } = parsed.data
    const pid = productId == null ? null : id.parse(productId)
    try {
      await db.$transaction(async (tx) => {
        const product = pid
          ? await tx.product.update({ where: { id: pid }, data: fields })
          : await tx.product.create({ data: fields })

        // Размеры: правим существующие, добавляем новые, убираем удалённые. Чужие id не принимаем.
        const existing = new Set((await tx.productSize.findMany({ where: { productId: product.id } })).map((s) => s.id))
        const kept = sizes.map((s) => s.id).filter((x): x is string => !!x && existing.has(x))
        await tx.productSize.deleteMany({ where: { productId: product.id, id: { notIn: kept } } })
        for (const [i, s] of sizes.entries()) {
          const data = { name: s.name, price: toTiyin(s.price), isDefault: s.isDefault, sortOrder: i }
          if (s.id && existing.has(s.id)) await tx.productSize.update({ where: { id: s.id }, data })
          else await tx.productSize.create({ data: { ...data, productId: product.id, key: randomUUID().slice(0, 8) } })
        }

        await tx.productOptionGroup.deleteMany({ where: { productId: product.id } })
        if (optionGroupIds.length)
          await tx.productOptionGroup.createMany({
            data: optionGroupIds.map((groupId, i) => ({ productId: product.id, groupId, sortOrder: i })),
          })
      })
    } catch (e) {
      if (isUnique(e)) return SLUG_TAKEN
      throw e
    }
    updateTag(CATALOG_TAG)
  })
}

/** Стоп-лист: товар скрывается из заказа, но остаётся в админке. */
export async function setProductAvailableAction(productId: unknown, value: unknown) {
  return adminAction(async () => {
    await db.product.update({ where: { id: id.parse(productId) }, data: { isAvailable: bool.parse(value) } })
    updateTag(CATALOG_TAG)
  })
}

/** Мягкое удаление: на товар ссылаются прошлые заказы. */
export async function deleteProductAction(productId: unknown) {
  return adminAction(async () => {
    await db.product.update({ where: { id: id.parse(productId) }, data: { deletedAt: new Date(), isAvailable: false } })
    updateTag(CATALOG_TAG)
  })
}

export async function saveCategoryAction(categoryId: unknown, input: unknown) {
  return adminAction(async () => {
    const parsed = categorySchema.safeParse(input)
    if (!parsed.success) return INVALID
    try {
      if (categoryId == null) await db.category.create({ data: parsed.data })
      else await db.category.update({ where: { id: id.parse(categoryId) }, data: parsed.data })
    } catch (e) {
      if (isUnique(e)) return SLUG_TAKEN
      throw e
    }
    updateTag(CATALOG_TAG)
  })
}

export async function setCategoryActiveAction(categoryId: unknown, value: unknown) {
  return adminAction(async () => {
    await db.category.update({ where: { id: id.parse(categoryId) }, data: { isActive: bool.parse(value) } })
    updateTag(CATALOG_TAG)
  })
}

export async function deleteCategoryAction(categoryId: unknown) {
  return adminAction(async () => {
    const cid = id.parse(categoryId)
    if (await db.product.count({ where: { categoryId: cid } })) return "В категории есть товары: перенесите их или выключите категорию"
    await db.category.delete({ where: { id: cid } })
    updateTag(CATALOG_TAG)
  })
}

export async function saveOptionAction(optionId: unknown, input: unknown) {
  return adminAction(async () => {
    const parsed = optionSchema.safeParse(input)
    if (!parsed.success) return INVALID
    const { groupId, ...rest } = parsed.data
    const data = { ...rest, price: toTiyin(rest.price) }
    if (optionId == null) {
      const count = await db.option.count({ where: { groupId } })
      await db.option.create({ data: { ...data, groupId, key: randomUUID().slice(0, 8), sortOrder: count } })
    } else await db.option.update({ where: { id: id.parse(optionId) }, data })
    updateTag(CATALOG_TAG)
  })
}

export async function setOptionAvailableAction(optionId: unknown, value: unknown) {
  return adminAction(async () => {
    await db.option.update({ where: { id: id.parse(optionId) }, data: { isAvailable: bool.parse(value) } })
    updateTag(CATALOG_TAG)
  })
}

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }
const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024


/** Загрузка фото в Vercel Blob. Возвращает публичную ссылку для поля image. */
export async function uploadImageAction(form: FormData): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  try {
    await requireAdmin()
  } catch {
    return { ok: false, error: "Нет доступа" }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return { ok: false, error: "Загрузка не настроена: нет BLOB_READ_WRITE_TOKEN" }
  const file = form.get("file")
  if (!(file instanceof File)) return { ok: false, error: "Выберите файл" }
  const ext = IMAGE_TYPES[file.type]
  if (!ext) return { ok: false, error: "Нужен JPG, PNG или WebP" }
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "Файл больше 3,5 МБ" }
  try {
    const blob = await put(`catalog/${randomUUID()}.${ext}`, file, { access: "public", contentType: file.type })
    return { ok: true, url: blob.url }
  } catch (e) {
    console.error("blob upload failed", e)
    return { ok: false, error: "Не удалось загрузить фото" }
  }
}

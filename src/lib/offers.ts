// Normalises an admin offer form submission into Offer fields.
export function offerFromBody(body: any) {
  return {
    title: body.title,
    bannerText: body.bannerText || undefined,
    discountType: body.discountType,
    value: Number(body.value),
    categories: Array.isArray(body.categories) ? body.categories : [],
    productCodes: Array.isArray(body.productCodes)
      ? body.productCodes.map((c: string) => String(c).trim()).filter(Boolean)
      : [],
    startsAt: new Date(body.startsAt),
    endsAt: new Date(body.endsAt),
    active: body.active ?? true,
    announce: !!body.announce,
  };
}

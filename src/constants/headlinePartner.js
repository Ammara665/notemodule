export const HEADLINE_PARTNER_NAME = "DayDream";
export const HEADLINE_PARTNER_LOGO = require("../../assets/images/daydream-green.jpg");

export function isHeadlinePartner(item) {
  return !!(item && item.isHeadlinePartner);
}

export function getSupplierLogoSource(item) {
  if (isHeadlinePartner(item)) return HEADLINE_PARTNER_LOGO;
  if (item?.logo) return { uri: item.logo };
  return null;
}

export function getSupplierLogoResizeMode(item) {
  return isHeadlinePartner(item) ? "contain" : "cover";
}

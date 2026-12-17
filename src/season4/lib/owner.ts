/** The app's owner and developer. Their name gets an "Owner" badge wherever it shows. */
export const OWNER_NAME = "Aryan Pol";

export const isOwner = (name: string | null | undefined) =>
  !!name && name.trim().replace(/\s+/g, " ").toLowerCase() === OWNER_NAME.toLowerCase();

export const APP_VERSION = "2.0";

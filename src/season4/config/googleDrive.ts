/**
 * Google keys for "Import photos from Google Drive" in the admin Profiles tab.
 *
 * Both values come from the app's own Google Cloud project (APIs & Services > Credentials).
 * They are not secrets: Google only accepts them from the websites listed on the key and
 * the OAuth client (lbplofficial.com and the Lovable preview address).
 * While either is empty, the import button explains that the Google setup isn't finished.
 */
export const GOOGLE_DRIVE = {
  /** OAuth 2.0 Client ID, type "Web application". Looks like 1234567890-abc123.apps.googleusercontent.com */
  clientId: "627898200488-9r6vtejm5a103aj7nd2a8d2nk7m9jbsb.apps.googleusercontent.com",
  /** API key, restricted to the Google Picker API. Looks like AIzaSy... */
  apiKey: "AIzaSyDX1Tr_5CKhmK0PxXAB-EINRr3xbgGlz8w",
};

export const driveImportReady = () => !!GOOGLE_DRIVE.clientId && !!GOOGLE_DRIVE.apiKey;

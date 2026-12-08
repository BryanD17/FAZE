/**
 * Vercel Function entry for the FAZE API.
 *
 * The Express app in server/ is built by the project's build command
 * (vercel.json) and served from here, so the website and the API deploy
 * together from main. vercel.json rewrites every /api/* request to this
 * function; the request keeps its original path, so the app's /api routes
 * match as they do under `npm start`.
 *
 * No app.listen(): Vercel calls the app as a request handler.
 */
import { createApp } from '../server/dist/src/app.js';

export default createApp();

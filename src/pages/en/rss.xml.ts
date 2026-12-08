import type { APIContext } from 'astro';
import { blogFeed } from '../../lib/feed';

export const GET = (context: APIContext) => blogFeed(context, 'en');

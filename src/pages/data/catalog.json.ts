import type { APIRoute } from 'astro';
import { getCatalog } from '../../lib/data-provider';

export const prerender = true;

export const GET: APIRoute = async () => {
  const catalog = await getCatalog();

  return new Response(JSON.stringify(catalog), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
